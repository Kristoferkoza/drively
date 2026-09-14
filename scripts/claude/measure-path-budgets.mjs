#!/usr/bin/env node
/**
 * L26-RUN-05 slice 2/2: measure the three paths the row names, against budgets.
 *
 * **Why a script and not a pytest.** A query count is a property of the code and
 * belongs in a gate that runs everywhere. A duration is a property of the
 * machine: this laptop, its disk, whatever else it was doing that minute. A
 * timing assertion in the ordinary test lane fails for reasons that have nothing
 * to do with the change under review, and a gate that cries wolf gets switched
 * off - which is how a performance budget usually dies.
 *
 * So the budget is recorded rather than enforced by default, the measurement is
 * one command, and the comparison is deliberate: it exits non-zero only when a
 * path is far outside its budget, not when it is a little slower than last week.
 *
 * Usage:
 *   node scripts/claude/measure-path-budgets.mjs
 *   node scripts/claude/measure-path-budgets.mjs --samples 40
 *   node scripts/claude/measure-path-budgets.mjs --json
 *
 * Expects a backend at DRIVELY_API_URL (default http://127.0.0.1:8000) seeded
 * with `seed_demo_data --with-synthetic-school-data`.
 *
 * The checkout path **writes**: every sample creates a checkout session. That is
 * fine on a development database and is the reason this never points anywhere
 * else.
 */

const DEFAULT_API_URL = 'http://127.0.0.1:8000';
const DEFAULT_SAMPLES = 25;
const DEMO_PASSWORD = 'StrongPass123!';
const DEMO_OWNER = 'owner@drively.com';
const DEMO_STUDENT = 'student@drively.com';
const DEMO_SCHOOL_SLUG = 'warszawa-autowera';

const SUBSCRIPTION_CONSENTS = [
    'TERMS_AND_CONDITIONS',
    'REFUND_POLICY',
    'DIGITAL_CONTENT_ACCESS',
    'SUBSCRIPTION_RENEWAL',
];

/**
 * Recorded 2026-08-04 on Windows 11 with podman (WSL2), the backend in a
 * container, against the demo seed. A baseline to notice movement against, not
 * a promise about production hardware.
 *
 * `tolerance` is what turns "slower" into "wrong": a path may drift by that
 * factor before this complains, because a laptop that is also transcoding video
 * is not a regression.
 */
export const PATH_BUDGETS = [
    { id: 'public-search', label: 'wyszukiwarka publiczna', p95Ms: 400, tolerance: 2.5 },
    { id: 'school-calendar-month', label: 'kalendarz szkoły na miesiąc', p95Ms: 600, tolerance: 2.5 },
    { id: 'checkout-create', label: 'utworzenie checkoutu', p95Ms: 900, tolerance: 2.5 },
];

export function percentile(values, fraction) {
    if (!values.length) return null;
    const sorted = [...values].sort((left, right) => left - right);
    // Nearest-rank: with twenty-five samples p95 is the twenty-fourth, and no
    // interpolation invents a number nobody measured.
    const rank = Math.ceil(fraction * sorted.length);
    return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

export function summarize(durations) {
    return {
        samples: durations.length,
        p50: percentile(durations, 0.5),
        p95: percentile(durations, 0.95),
        max: durations.length ? Math.max(...durations) : null,
    };
}

export function verdictFor({ p95, budget }) {
    if (p95 === null || p95 === undefined) return { state: 'unmeasured', detail: 'no samples' };
    const ceiling = Math.round(budget.p95Ms * budget.tolerance);
    if (p95 <= budget.p95Ms) return { state: 'ok', detail: `${p95} ms within the ${budget.p95Ms} ms budget` };
    if (p95 <= ceiling) {
        return {
            state: 'drift',
            detail: `${p95} ms over the ${budget.p95Ms} ms budget, under the ${ceiling} ms tolerance`,
        };
    }
    return { state: 'over', detail: `${p95} ms over the ${ceiling} ms tolerance` };
}

export function monthRange(today = new Date()) {
    const year = today.getUTCFullYear();
    const month = today.getUTCMonth();
    const pad = (value) => String(value).padStart(2, '0');
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return {
        dateFrom: `${year}-${pad(month + 1)}-01`,
        dateTo: `${year}-${pad(month + 1)}-${pad(lastDay)}`,
    };
}

const parseArgs = (argv) => ({
    json: argv.includes('--json'),
    samples: (() => {
        const index = argv.indexOf('--samples');
        const value = index >= 0 ? Number(argv[index + 1]) : Number.NaN;
        return Number.isFinite(value) && value > 0 ? Math.floor(value) : DEFAULT_SAMPLES;
    })(),
});

async function login(apiUrl, email) {
    const response = await fetch(`${apiUrl}/api/v1/auth/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: DEMO_PASSWORD }),
    });
    if (!response.ok) throw new Error(`login ${email}: ${response.status}`);
    return (await response.json()).access;
}

async function timeRequest(url, init) {
    const started = performance.now();
    const response = await fetch(url, init);
    await response.arrayBuffer();
    return { ms: Math.round(performance.now() - started), status: response.status };
}

async function measure(samples, call) {
    const durations = [];
    let lastStatus = null;
    for (let index = 0; index < samples; index += 1) {
        const { ms, status } = await call(index);
        lastStatus = status;
        if (status < 400) durations.push(ms);
    }
    return { ...summarize(durations), status: lastStatus };
}

async function main() {
    const { json, samples } = parseArgs(process.argv.slice(2));
    const apiUrl = (process.env.DRIVELY_API_URL ?? DEFAULT_API_URL).replace(/\/$/, '');
    const schoolSlug = process.env.DRIVELY_SCHOOL_SLUG ?? DEMO_SCHOOL_SLUG;

    const ownerToken = await login(apiUrl, DEMO_OWNER);
    const studentToken = await login(apiUrl, DEMO_STUDENT);
    const { dateFrom, dateTo } = monthRange();

    const calls = {
        'public-search': () => timeRequest(`${apiUrl}/api/v1/schools/search/`),
        'school-calendar-month': () =>
            timeRequest(
                `${apiUrl}/api/v1/schools/memberships/${schoolSlug}/calendar/range/` +
                    `?dateFrom=${dateFrom}&dateTo=${dateTo}`,
                { headers: { Authorization: `Bearer ${ownerToken}` } },
            ),
        'checkout-create': () =>
            timeRequest(`${apiUrl}/api/v1/payments/checkout-sessions/`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${studentToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    priceCode: 'theory-monthly',
                    acceptedConsents: SUBSCRIPTION_CONSENTS,
                }),
            }),
    };

    const results = [];
    for (const budget of PATH_BUDGETS) {
        const measured = await measure(samples, calls[budget.id]);
        results.push({ ...budget, ...measured, verdict: verdictFor({ p95: measured.p95, budget }) });
    }

    if (json) {
        console.log(JSON.stringify({ apiUrl, samples, dateFrom, dateTo, results }, null, 2));
    } else {
        console.log(`Path budgets, ${samples} samples, ${apiUrl}\n`);
        for (const result of results) {
            console.log(
                `  ${result.label.padEnd(28)} p50 ${String(result.p50).padStart(4)} ms  ` +
                    `p95 ${String(result.p95).padStart(4)} ms  max ${String(result.max).padStart(4)} ms  ` +
                    `, ${result.verdict.state} (${result.verdict.detail})`,
            );
        }
    }

    const over = results.filter((result) => result.verdict.state === 'over');
    if (over.length) {
        console.error(`\n${over.length} path(s) over the budget tolerance.`);
        process.exitCode = 1;
    }
}

const invokedDirectly =
    process.argv[1] && process.argv[1].replaceAll('\\', '/').endsWith('measure-path-budgets.mjs');
if (invokedDirectly) {
    await main();
}
