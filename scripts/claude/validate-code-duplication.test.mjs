#!/usr/bin/env node
import { readFileSync } from 'node:fs';

import {
    SCAN_GROUPS,
    baselineGrowth,
    cloneKey,
    introducedClones,
    shrunkBaseline,
} from './validate-code-duplication.mjs';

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

const clone = (fragment, where = 'a.ts') => ({ format: 'typescript', fragment, firstFile: { name: where } });
const onRedBase = [clone('const a = 1;'), clone('const b = 2;')];

check(
    'a clone is the same clone wherever it sits, whitespace at its edges aside',
    cloneKey(clone('  const a = 1;\n', 'a.ts')) === cloneKey(clone('const a = 1;', 'moved/b.ts')),
);
check('a branch adding nothing to a red base introduces nothing', introducedClones(onRedBase, onRedBase).length === 0);
const extra = introducedClones([...onRedBase, clone('const c = 3;')], onRedBase);
check(
    'a red base does not hide a clone the branch adds',
    extra.length === 1 && extra[0].fragment === 'const c = 3;',
    JSON.stringify(extra),
);
const repeated = introducedClones([clone('const a = 1;'), clone('const a = 1;', 'c.ts')], [clone('const a = 1;')]);
check(
    'a second copy of a clone the base already has counts as new',
    repeated.length === 1 && repeated[0].firstFile.name === 'c.ts',
    JSON.stringify(repeated),
);
check(
    'a clone the branch removed is not reported',
    introducedClones([clone('const a = 1;')], onRedBase).length === 0,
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
