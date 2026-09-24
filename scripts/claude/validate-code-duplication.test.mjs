#!/usr/bin/env node
import { baselineGrowth } from './validate-code-duplication.mjs';

let failed = 0;
function check(name, ok, detail = '') {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`);
    if (!ok) failed += 1;
}

const base = { version: 1, fingerprints: { aaa: 1, bbb: 2 } };

check('an unchanged baseline has not grown', baselineGrowth(base, base).length === 0);
check(
    'a baseline that lost a clone has not grown',
    baselineGrowth(base, { fingerprints: { bbb: 1 } }).length === 0,
);
const added = baselineGrowth(base, { fingerprints: { aaa: 1, bbb: 2, ccc: 1 } });
check('a new fingerprint counts as growth', added.join() === 'ccc', JSON.stringify(added));
const raised = baselineGrowth(base, { fingerprints: { aaa: 2, bbb: 2 } });
check('a higher count for a known fingerprint counts as growth', raised.join() === 'aaa', JSON.stringify(raised));
check('a missing fingerprints map reads as empty', baselineGrowth(null, {}).length === 0);

if (failed) {
    console.error(`${failed} check(s) failed`);
    process.exit(1);
}
