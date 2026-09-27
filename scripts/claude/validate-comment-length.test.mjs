#!/usr/bin/env node
import {
    baselineGrowth,
    commentViolations,
    isMeasured,
    longBlocks,
    parsedByValidators,
} from './validate-comment-length.mjs';

let failed = 0;
function check(name, ok, detail = '') {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`);
    if (!ok) failed += 1;
}

const source = (...lines) => lines.join('\n');
const slashes = (count) => Array.from({ length: count }, (_, i) => `    // reason ${i + 1}`);

check('three comment lines pass', longBlocks('a.ts', source('const a = 1;', ...slashes(3), 'f();')).length === 0);
const four = longBlocks('a.ts', source('const a = 1;', ...slashes(4), 'f();'));
check('four comment lines are a long block on its first line', four.length === 1 && four[0].line === 2 && four[0].lines === 4, JSON.stringify(four));
check('a blank line splits a run', longBlocks('a.ts', source(...slashes(2), '', ...slashes(2))).length === 0);
check('an empty `//` line is not text', longBlocks('a.ts', source(...slashes(3), '    //')).length === 0);

const jsdoc = source('/**', ' * one', ' *', ' * two', ' * three', ' */', 'export const x = 1;');
check('JSDoc counts text lines, not delimiters', longBlocks('a.ts', jsdoc).length === 0);
const jsx = source('<div>', '    {/* one', '        two', '        three', '        four */}', '</div>');
check('a JSX comment is a block', longBlocks('a.tsx', jsx).length === 1);
check('a trailing comment after code is not a block', longBlocks('a.ts', source('f(); // one', 'g(); // two', 'h(); // three', 'i(); // four')).length === 0);

const reason = source(...slashes(4), '    // eslint-disable-next-line security/detect-object-injection -- index is local.');
check('the reason above an eslint-disable stays whole', longBlocks('a.ts', reason).length === 0);
const beforeDirective = source('/*', ...slashes(4).map((line) => line.replace('//', ' *')), ' */', '/* eslint-disable no-console */');
check('a block directly above an eslint-disable stays whole', longBlocks('a.ts', beforeDirective).length === 0);
check('a @knipignore block stays whole', longBlocks('a.ts', source('/**', ' * a', ' * b', ' * c', ' * d', ' * @knipignore', ' */')).length === 0);

const hashes = source('x = 1', '# one', '# two', '# three', '# four', 'y = 2');
check('a run of `#` lines is a block', longBlocks('a.py', hashes).length === 1);
const docstring = source('def f():', '    """One.', '', '    Two.', '    Three.', '    Four.', '    """', '    return 1');
const doc = longBlocks('a.py', docstring);
check('a function docstring is a block', doc.length === 1 && doc[0].line === 2 && doc[0].lines === 4, JSON.stringify(doc));
check('a module docstring is a block', longBlocks('a.py', source('"""One.', 'Two.', 'Three.', 'Four."""', 'import os')).length === 1);
const argument = source('cursor.execute(', '    """', '    SELECT 1', '    FROM a', '    WHERE b', '    AND c', '    """', ')');
check('a multi-line string passed as an argument is code', longBlocks('a.py', argument).length === 0);
check('a one-line docstring passes', longBlocks('a.py', source('class A:', '    """One."""', '    x = 1')).length === 0);
check('a shebang is not a comment', longBlocks('a.py', source('#!/usr/bin/env python', 'import os')).length === 0);

const same = longBlocks('a.ts', source(...slashes(4))).map((block) => block.id)[0];
const moved = longBlocks('b.ts', source('f();', '', ...slashes(4))).map((block) => block.id)[0];
check('the fingerprint follows the text, not the position', same === moved);

for (const file of [
    'apps/web/src/app/page.tsx',
    'apps/web/tests/lib/rate-limit-copy.test.ts',
    'apps/mobile/src/lib/api.ts',
    'apps/backend/apps/schools/services/lessons.py',
    'apps/backend/tests/schools/test_services.py',
    'scripts/claude/validate-backlog.mjs',
    '.claude/hooks/checkpoint-work.mjs',
]) {
    check(`${file} is measured`, isMeasured(file));
}
for (const file of [
    'apps/backend/apps/schools/migrations/0074_row_level_security.py',
    'apps/web/src/components/ui/button.tsx',
    'apps/web/.claude/skills/ui-ux-pro-max/scripts/design_system.py',
    'apps/web/src/app/globals.css',
    'docs/backlog/zadania.md',
]) {
    check(`${file} is not measured`, !isMeasured(file));
}

const parsed = parsedByValidators(
    ["const SOURCE = 'apps/backend/apps/schools/permissions.py';", 'readFileSync(`apps/web/src/gone.ts`)'],
    (file) => file !== 'apps/web/src/gone.ts',
);
check('a file a validator names is left alone', parsed.has('apps/backend/apps/schools/permissions.py'));
check('a path that does not exist is ignored', !parsed.has('apps/web/src/gone.ts'));

const block = (id, line = 1) => ({ id, line, lines: 4 });
const baseline = { 'apps/web/src/a.ts': ['aaa'] };
check('a baseline block passes', commentViolations({ 'apps/web/src/a.ts': [block('aaa')] }, baseline).length === 0);
const added = commentViolations({ 'apps/web/src/a.ts': [block('aaa'), block('bbb', 40)] }, baseline);
check('a new block names its file and line', added.length === 1 && added[0].startsWith('apps/web/src/a.ts:40:'), JSON.stringify(added));
const copied = commentViolations({ 'apps/web/src/a.ts': [block('aaa'), block('aaa', 90)] }, baseline);
check('a second copy of a baseline block is new', copied.length === 1 && copied[0].includes(':90:'), JSON.stringify(copied));
const shortened = commentViolations({}, baseline);
check('a shortened block asks for the baseline rewrite', shortened.length === 1 && shortened[0].includes('rewrite the baseline'));

check('an unchanged baseline did not grow', baselineGrowth(baseline, baseline).length === 0);
check('an added fingerprint counts as growth', baselineGrowth(baseline, { 'apps/web/src/a.ts': ['aaa', 'bbb'] }).length === 1);
check('a new file counts as growth', baselineGrowth(baseline, { ...baseline, 'apps/web/src/b.ts': ['ccc'] }).length === 1);
check('a shrunk baseline did not grow', baselineGrowth(baseline, {}).length === 0);

if (failed) {
    console.error(`${failed} check(s) failed`);
    process.exit(1);
}
