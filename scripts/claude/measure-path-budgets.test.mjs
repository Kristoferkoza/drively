#!/usr/bin/env node
import {
    PATH_BUDGETS,
    monthRange,
    percentile,
    summarize,
    verdictFor,
} from './measure-path-budgets.mjs';

let failed = 0;
function check(name, ok, detail = '') {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`);
    if (!ok) failed += 1;
}

// percentile: nearest-rank, so every reported number is one somebody measured.
check('p95 of twenty-five samples is the twenty-fourth', percentile(
    Array.from({ length: 25 }, (_, index) => index + 1),
    0.95,
) === 24);
check('p50 of an odd sample is the middle one', percentile([5, 1, 3], 0.5) === 3);
check('percentile of nothing is null', percentile([], 0.95) === null);
check('a single sample is its own p95', percentile([7], 0.95) === 7);
check('order of the input does not matter', percentile([9, 1, 5, 3, 7], 0.95) === 9);

// summarize
const summary = summarize([10, 20, 30, 40]);
check('summary counts its samples', summary.samples === 4);
check('summary reports the maximum', summary.max === 40);
check('empty summary reports nulls', summarize([]).p95 === null && summarize([]).max === null);

// verdictFor: the three states the script can report.
const budget = { p95Ms: 400, tolerance: 2.5 };
check('inside budget is ok', verdictFor({ p95: 399, budget }).state === 'ok');
check('exactly at budget is ok', verdictFor({ p95: 400, budget }).state === 'ok');
check('over budget but inside tolerance is drift', verdictFor({ p95: 776, budget }).state === 'drift');
check('exactly at tolerance is still drift', verdictFor({ p95: 1000, budget }).state === 'drift');
check('past tolerance is over', verdictFor({ p95: 1001, budget }).state === 'over');
check('no samples is unmeasured', verdictFor({ p95: null, budget }).state === 'unmeasured');
// The refusing status is what makes `unmeasured` actionable: without it, a 404
// from a switched-off route reads as a broken script rather than a missing one.
check(
    'unmeasured names the status that refused',
    verdictFor({ p95: null, budget, status: 404 }).detail.includes('404'),
    verdictFor({ p95: null, budget, status: 404 }).detail,
);

// A drift verdict must name both numbers, or the report is not actionable.
const drift = verdictFor({ p95: 776, budget });
check('drift names the measurement and the budget',
    drift.detail.includes('776') && drift.detail.includes('400'));

// monthRange covers a whole month, including the short ones.
const february = monthRange(new Date(Date.UTC(2026, 1, 15)));
check('february ends on the 28th in 2026', february.dateTo === '2026-02-28', february.dateTo);
check('the range starts on the first', february.dateFrom === '2026-02-01', february.dateFrom);
const december = monthRange(new Date(Date.UTC(2026, 11, 3)));
check('december ends on the 31st', december.dateTo === '2026-12-31', december.dateTo);
const leapFebruary = monthRange(new Date(Date.UTC(2028, 1, 10)));
check('a leap february ends on the 29th', leapFebruary.dateTo === '2028-02-29', leapFebruary.dateTo);

// The recorded budgets have to stay usable by the script.
check('every budget has an id, a label and a ceiling', PATH_BUDGETS.every(
    (entry) => entry.id && entry.label && entry.p95Ms > 0 && entry.tolerance > 1,
));
// By id rather than by count: the list is the pilot's four panel screens, and a
// count says nothing about *which* paths are in it. A marketplace route or a
// checkout here would measure a surface the pilot never serves, which is how the
// public search sat in this list answering 404 while the run reported success.
const PILOT_PATH_IDS = [
    'school-calendar-month',
    'school-students-list',
    'school-operations-inbox',
    'school-outstanding-documentation',
];
const measuredIds = PATH_BUDGETS.map((entry) => entry.id);
check(
    'the budgets are exactly the pilot paths',
    JSON.stringify(measuredIds) === JSON.stringify(PILOT_PATH_IDS),
    measuredIds.join(', '),
);

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
