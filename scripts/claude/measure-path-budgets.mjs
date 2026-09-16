#!/usr/bin/env node
/**
 * Measure the panel paths the pilot actually serves, against budgets.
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
 * **Every path here is one the pilot serves.** The public search and the
 * checkout were measured until the product turned into a single-school CRM, and
 * both then described surfaces nobody reaches: the search answers 404 whenever
 * FEATURE_MARKETPLACE is off, which is the default, and the checkout sells a
 * subscription the pilot does not offer. A budget for a route that is switched
 * off measures nothing while looking measured, which is worse than no budget.
 *
 * Usage:
 *   node scripts/claude/measure-path-budgets.mjs
 *   node scripts/claude/measure-path-budgets.mjs --samples 40
 *   node scripts/claude/measure-path-budgets.mjs --json
 *
 * Expects a backend at DRIVELY_API_URL (default http://127.0.0.1:8000) seeded
 * with `seed_demo_data --with-synthetic-school-data`.
 *
 * Every path reads; none of them writes. That is a property worth keeping, so
 * a path that needs a POST belongs behind its own flag rather than in this list.
 */

const DEFAULT_API_URL = 'http://127.0.0.1:8000';
const DEFAULT_SAMPLES = 25;
const DEMO_PASSWORD = 'StrongPass123!';
const DEMO_OWNER = 'owner@drively.com';
const DEMO_SCHOOL_SLUG = 'warszawa-autowera';

/**
 * The four screens the office keeps open all day, so one budget covers them: they
 * are the same kind of page, a scoped list the panel renders on every visit.
 *
 * `tolerance` is what turns "slower" into "wrong": a path may drift by that
 * factor before this complains, because a laptop that is also transcoding video
 * is not a regression. The budget is a target rather than a record of the day it
 * was measured; writing down whatever a path happened to do would turn a defect
 * into a specification.
 */
export const PATH_BUDGETS = [
    { id: 'school-calendar-month', label: 'kalendarz szkoły na miesiąc', p95Ms: 600, tolerance: 2.5 },
    { id: 'school-students-list', label: 'lista kursantów', p95Ms: 600, tolerance: 2.5 },
    { id: 'school-operations-inbox', label: 'skrzynka operacyjna', p95Ms: 600, tolerance: 2.5 },
    {
        id: 'school-outstanding-documentation',
        label: 'zaległa dokumentacja',
        p95Ms: 600,
        tolerance: 2.5,
    },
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

export function verdictFor({ p95, budget, status }) {
    if (p95 === null || p95 === undefined) {
        // Name the refusal: "no samples" sent a reader looking for a broken
        // script when the real answer was a 404 from a switched-off route.
        return {
            state: 'unmeasured',
            detail: status ? `no usable sample, last response ${status}` : 'no samples',
        };
    }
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
    const { dateFrom, dateTo } = monthRange();

    const panel = (path) =>
        timeRequest(`${apiUrl}/api/v1/schools/memberships/${schoolSlug}/${path}`, {
            headers: { Authorization: `Bearer ${ownerToken}` },
        });

    const calls = {
        'school-calendar-month': () =>
            panel(`calendar/range/?dateFrom=${dateFrom}&dateTo=${dateTo}`),
        'school-students-list': () => panel('students/'),
        'school-operations-inbox': () => panel('operations/inbox/'),
        'school-outstanding-documentation': () => panel('lessons/documentation/outstanding/'),
    };

    const results = [];
    for (const budget of PATH_BUDGETS) {
        const measured = await measure(samples, calls[budget.id]);
        results.push({
            ...budget,
            ...measured,
            verdict: verdictFor({ p95: measured.p95, budget, status: measured.status }),
        });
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
    // A path that produced no usable sample used to exit 0, so a route answering
    // 404 read as a clean run: the one outcome that must never look like a pass,
    // because it is the absence of a measurement rather than a good one.
    const unmeasured = results.filter((result) => result.verdict.state === 'unmeasured');
    if (unmeasured.length) {
        const named = unmeasured
            .map((result) => `${result.id} (${result.verdict.detail})`)
            .join(', ');
        console.error(`\n${unmeasured.length} path(s) produced no usable sample: ${named}.`);
    }
    if (over.length) {
        console.error(`\n${over.length} path(s) over the budget tolerance.`);
    }
    if (over.length || unmeasured.length) {
        process.exitCode = 1;
    }
}

const invokedDirectly =
    process.argv[1] && process.argv[1].replaceAll('\\', '/').endsWith('measure-path-budgets.mjs');
if (invokedDirectly) {
    await main();
}
