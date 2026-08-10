#!/usr/bin/env node
/**
 * Authorization probe for the Phase 7 audit (rubric section M).
 *
 * Rule M3 says that hiding a thing in the interface is not a gate, and that the
 * API has to refuse it too. Nobody had checked that with a request: the audit so
 * far opened routes in a browser, which only ever exercises the paths the
 * interface is willing to offer. This asks the API directly, as every role, and
 * prints the shape of the answer.
 *
 * Two questions, deliberately separated:
 *
 *   --matrix  which roles reach which module. Parameterless GET routes only,
 *             because a 404 on an id nobody owns says nothing about permission.
 *   --idor    whether an object belonging to someone else can be fetched by id.
 *             Identifiers are harvested from real list responses, never guessed,
 *             and replayed as the other roles and against a foreign school.
 *
 * Usage:
 *   node scripts/claude/faza7-api-probe.mjs --matrix --roles owner,instructor
 *   node scripts/claude/faza7-api-probe.mjs --idor --owner-role owner
 *
 * Output: JSON lines on stdout, token cache in .claude/runtime/faza7/tokens.json
 * (gitignored). The backend is expected to be up already.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const API = process.env.DRIVELY_API_URL ?? 'http://127.0.0.1:8000';
const OUT = path.join('.claude', 'runtime', 'faza7');
const TOKENS = path.join(OUT, 'tokens.json');
const ROUTES = path.join(OUT, 'api-routes.txt');
const PASSWORD = 'StrongPass123!';

const ACCOUNTS = {
    owner: 'owner@drively.com',
    manager: 'manager@drively.com',
    office: 'school-office@drively.com',
    'office-docs': 'office-docs@drively.com',
    'office-pricing': 'office-pricing@drively.com',
    'payments-staff': 'payments-staff@drively.com',
    instructor: 'instructor@drively.com',
    'instructor-new': 'instructor-new@drively.com',
    student: 'student@drively.com',
    candidate: 'candidate@drively.com',
    passed: 'passed@drively.com',
    anon: null,
};

/**
 * Splits the URLconf dump into the routes worth asking about.
 *
 * Exported because the filter is the whole judgement of this script: probing a
 * password-reset endpoint would lock the demo accounts out of the audit, and
 * probing a parameterised route without an id would report 404 for every role
 * and read as "everyone is correctly denied".
 */
export function classifyRoutes(lines) {
    const skip = /auth\/(token|register|logout|password|email|oauth)|api\/(docs|schema)|healthz/;
    const routes = lines
        .map((line) => line.trim())
        .filter(Boolean)
        .filter((line) => !skip.test(line));
    return {
        plain: routes.filter((r) => !r.includes('<')),
        parameterised: routes.filter((r) => r.includes('<')),
    };
}

/** Turns `api/v1/x/<uuid:pk>/` into the list route `api/v1/x/` it hangs off. */
export function listRouteFor(route) {
    const cut = route.indexOf('<');
    if (cut === -1) return null;
    const head = route.slice(0, cut);
    return head.endsWith('/') ? head : `${head}/`;
}

/** Reads whatever a DRF list endpoint calls its rows and pulls their ids. */
export function harvestIds(body, limit = 3) {
    const rows = Array.isArray(body) ? body : (body?.results ?? body?.items ?? []);
    if (!Array.isArray(rows)) return [];
    const ids = [];
    for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const id = row.uuid ?? row.id ?? row.slug ?? row.pk;
        if (typeof id === 'string' || typeof id === 'number') ids.push(String(id));
        if (ids.length >= limit) break;
    }
    return ids;
}

/**
 * Answers are classified by shape, not by code alone: 200 with an empty list and
 * 200 with somebody else's data are the same status and opposite outcomes.
 */
export function shapeOf(status, body) {
    if (status === 401) return 'unauthenticated';
    // 429 is the rate limiter, not a permission boundary. Folding it into
    // "denied" would let a throttled run read as a clean authorization result,
    // which is the most dangerous way for this probe to be wrong.
    if (status === 429) return 'throttled';
    if (status === 403) return 'forbidden';
    if (status === 404) return 'not-found';
    if (status >= 500) return 'server-error';
    if (status >= 400) return 'rejected';
    const rows = Array.isArray(body) ? body : (body?.results ?? body?.items ?? null);
    if (Array.isArray(rows)) return rows.length === 0 ? 'empty-list' : `list:${rows.length}`;
    if (body && typeof body === 'object') return 'object';
    return 'ok';
}

const argv = process.argv.slice(2);
const flag = (name, fallback = null) => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? fallback : (argv[i + 1] ?? true);
};

async function tokenFor(role, cache, { force = false } = {}) {
    if (role === 'anon') return null;
    if (cache[role] && !force) return cache[role];
    const response = await fetch(`${API}/api/v1/auth/token/`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: ACCOUNTS[role], password: PASSWORD }),
    });
    if (!response.ok) throw new Error(`token ${role}: HTTP ${response.status} ${(await response.text()).slice(0, 120)}`);
    const body = await response.json();
    // The pair is issued together; only the access half is used here, but the
    // login endpoint is throttled at 5/min per account, so it gets cached.
    cache[role] = body.access ?? body.accessToken ?? body.token;
    writeFileSync(TOKENS, JSON.stringify(cache, null, 2));
    return cache[role];
}

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const PACE = Number(process.env.DRIVELY_PROBE_PACE ?? 350);

/**
 * One request, paced, and retried once when the throttle answers.
 *
 * Without the retry a long run turns into a wall of 429 after the first minute
 * and every remaining route is recorded as untested. Retrying once on the
 * server's own Retry-After is cheaper than re-running the whole probe, and the
 * shape stays `throttled` if the second try is refused too, so nothing is ever
 * silently counted as a denial.
 */
async function ask(route, token, { retry = true } = {}) {
    const url = `${API}/${route.replace(/^\//, '')}`;
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    try {
        await wait(PACE);
        const response = await fetch(url, { headers, redirect: 'manual' });
        if (response.status === 429 && retry) {
            const after = Number(response.headers.get('retry-after') ?? 0);
            await wait(Math.min(Math.max(after * 1000, 5000), 65000));
            return ask(route, token, { retry: false });
        }
        const text = await response.text();
        let body = null;
        try { body = JSON.parse(text); } catch { body = null; }
        return { status: response.status, body, text: text.slice(0, 200) };
    } catch (error) {
        return { status: 0, body: null, text: String(error).slice(0, 120) };
    }
}

const invokedDirectly = process.argv[1]
    && pathToFileURL(process.argv[1]).href === import.meta.url;

if (invokedDirectly) {
    mkdirSync(OUT, { recursive: true });
    const cache = existsSync(TOKENS) ? JSON.parse(readFileSync(TOKENS, 'utf8')) : {};

    /**
     * A request that survives its own token expiring mid-run.
     *
     * The access token outlives neither a long matrix nor a long IDOR pass, and
     * a stale one answers 401 on every route. Read as authorization, that is a
     * report claiming the product denies everything to everyone. So a 401 buys
     * exactly one fresh token and one retry; a second 401 is the real answer.
     */
    const askAs = async (route, role) => {
        const token = await tokenFor(role, cache);
        const first = await ask(route, token);
        if (first.status !== 401 || role === 'anon') return first;
        return ask(route, await tokenFor(role, cache, { force: true }));
    };
    const { plain, parameterised } = classifyRoutes(readFileSync(ROUTES, 'utf8').split('\n'));
    const roles = String(flag('roles', 'owner,office,instructor,student,anon'))
        .split(',').map((r) => r.trim()).filter(Boolean);

    if (flag('matrix')) {
        for (const role of roles) {
            for (const route of plain) {
                const answer = await askAs(route, role);
                console.log(JSON.stringify({
                    role, route, status: answer.status, shape: shapeOf(answer.status, answer.body),
                    // A denial is only useful if it says what is missing, so the
                    // wording travels with the code.
                    says: answer.status >= 400 ? answer.text.replace(/\s+/g, ' ').slice(0, 140) : undefined,
                }));
            }
        }
    } else if (flag('idor')) {
        const ownerRole = String(flag('owner-role', 'owner'));
        const foreignSlug = String(flag('foreign-slug', 'krakow-autodrive'));
        // One list per parent route, not one per detail route: several detail
        // routes hang off the same collection and re-fetching it for each would
        // multiply the traffic without adding a single new identifier.
        const harvested = new Map();
        for (const route of parameterised) {
            const list = listRouteFor(route);
            if (!list || harvested.has(list)) continue;
            const answer = await askAs(list, ownerRole);
            harvested.set(list, answer.status < 300 ? harvestIds(answer.body) : []);
        }
        for (const route of parameterised) {
            const list = listRouteFor(route);
            const ids = harvested.get(list) ?? [];
            if (!ids.length) continue;
            const concrete = route.replace(/<[^>]+>/, ids[0]);
            if (concrete.includes('<')) continue; // more than one parameter, out of scope here
            for (const role of roles) {
                const answer = await askAs(concrete, role);
                console.log(JSON.stringify({
                    probe: 'idor', role, route: concrete, status: answer.status,
                    shape: shapeOf(answer.status, answer.body),
                    says: answer.status >= 400 ? answer.text.replace(/\s+/g, ' ').slice(0, 120) : undefined,
                }));
            }
        }
        // Tenant isolation without a second account: the same owner, pointed at
        // a school that is not theirs. PRODUCT.md 11 calls this non-negotiable.
        //
        // The slug has to be a school that really exists. Pointed at a name
        // nobody registered, every route answers 404 for the trivial reason and
        // the run reads as "isolation holds" while having tested nothing. This
        // check has already caught exactly that once.
        const exists = await ask(`api/v1/schools/public/by-slug/${foreignSlug}/`, null);
        if (exists.status >= 400) {
            console.log(JSON.stringify({
                probe: 'tenant', error: `szkola ${foreignSlug} nie istnieje (HTTP ${exists.status}), sonda izolacji pominieta`,
            }));
        } else {
        for (const route of [...plain, ...parameterised].filter((r) => r.includes('<slug'))) {
            const concrete = route.replace(/<slug:[^>]+>/, foreignSlug).replace(/<[^>]+>/g, '00000000-0000-0000-0000-000000000000');
            const answer = await askAs(concrete, ownerRole);
            console.log(JSON.stringify({
                probe: 'tenant', role: ownerRole, route: concrete, status: answer.status,
                shape: shapeOf(answer.status, answer.body),
                says: answer.status >= 400 ? answer.text.replace(/\s+/g, ' ').slice(0, 120) : undefined,
            }));
        }
        }
    } else {
        console.log(`plain: ${plain.length}, parameterised: ${parameterised.length}`);
        console.log('pass --matrix or --idor');
    }
}
