#!/usr/bin/env node
import { baselineGrowth, countLines, isMeasured, lengthViolations } from './validate-file-length.mjs';

let failed = 0;
function check(name, ok, detail = '') {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`);
    if (!ok) failed += 1;
}

check('lines are counted without the trailing newline', countLines('a\nb\n') === 2);
check('a last line without a newline still counts', countLines('a\nb') === 2);
check('an empty file has no lines', countLines('') === 0);

for (const file of [
    'apps/web/src/app/page.tsx',
    'apps/mobile/src/lib/api.ts',
    'apps/backend/apps/schools/services/lessons.py',
    'scripts/claude/validate-backlog.mjs',
]) {
    check(`${file} is measured`, isMeasured(file));
}
for (const file of [
    'apps/web/tests/lib/rate-limit-copy.test.ts',
    'apps/mobile/src/features/reviews/api.test.ts',
    'apps/backend/tests/schools/test_services.py',
    'apps/backend/apps/schools/migrations/0074_row_level_security.py',
    'apps/web/src/components/ui/button.tsx',
    'apps/backend/apps/common/demo_seed/runner.py',
    'scripts/claude/validate-backlog.test.mjs',
    'apps/web/src/app/globals.css',
    'docs/backlog/zadania.md',
    'apps/web/.claude/skills/ui-ux-pro-max/scripts/design_system.py',
]) {
    check(`${file} is not measured`, !isMeasured(file));
}

const baseline = { 'apps/web/src/long.tsx': 520 };
check(
    'a file within the limit passes',
    lengthViolations({ 'apps/web/src/short.tsx': 400, 'apps/web/src/long.tsx': 520 }, baseline).length === 0,
);
const newLong = lengthViolations({ 'apps/web/src/new.tsx': 401, 'apps/web/src/long.tsx': 520 }, baseline);
check(
    'a new file over the limit fails with its name and line count',
    newLong.length === 1 && newLong[0].includes('apps/web/src/new.tsx') && newLong[0].includes('401'),
    JSON.stringify(newLong),
);
const grew = lengthViolations({ 'apps/web/src/long.tsx': 521 }, baseline);
check(
    'a baseline file that grows fails with its name and line count',
    grew.length === 1 && grew[0].includes('apps/web/src/long.tsx') && grew[0].includes('521'),
    JSON.stringify(grew),
);
const shrank = lengthViolations({ 'apps/web/src/long.tsx': 480 }, baseline);
check('a baseline file that shrank asks for the lower entry', shrank.length === 1 && shrank[0].includes('480'), JSON.stringify(shrank));
const split = lengthViolations({ 'apps/web/src/long.tsx': 300 }, baseline);
check('a baseline file now within the limit asks to be removed', split.length === 1 && split[0].includes('remove'), JSON.stringify(split));

check('an unchanged baseline has not grown', baselineGrowth(baseline, baseline).length === 0);
check('a shorter baseline has not grown', baselineGrowth(baseline, {}).length === 0);
check('a new entry counts as growth', baselineGrowth(baseline, { ...baseline, 'apps/x.ts': 410 }).length === 1);
check('a raised entry counts as growth', baselineGrowth(baseline, { 'apps/web/src/long.tsx': 530 }).length === 1);

if (failed) {
    console.error(`${failed} check(s) failed`);
    process.exit(1);
}
