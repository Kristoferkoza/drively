#!/usr/bin/env node
import { readFileSync } from 'node:fs';

import { SCAN_GROUPS, baselineGrowth, shrunkBaseline } from './validate-code-duplication.mjs';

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

const shrunk = shrunkBaseline({ version: 1, fingerprints: { bbb: 2, aaa: 3, gone: 1 } }, { aaa: 1, bbb: 4, fresh: 1 });
check(
    'a shrunk baseline keeps only old fingerprints still found, at the lower count, sorted',
    JSON.stringify(shrunk) === JSON.stringify({ version: 1, fingerprints: { aaa: 1, bbb: 2 } }),
    JSON.stringify(shrunk),
);

// A root added to .jscpd.json but to no scan group would go unchecked by the gate.
const configured = JSON.parse(readFileSync(new URL('../../.jscpd.json', import.meta.url), 'utf8')).path;
const grouped = SCAN_GROUPS.flat();
check(
    'every configured scan root sits in exactly one group',
    configured.length === grouped.length && configured.every((root) => grouped.filter((entry) => entry === root).length === 1),
    JSON.stringify({ configured, grouped }),
);

if (failed) {
    console.error(`${failed} check(s) failed`);
    process.exit(1);
}
