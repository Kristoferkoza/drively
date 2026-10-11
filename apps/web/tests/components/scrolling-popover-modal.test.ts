import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// Paths are literal against the runner's cwd (`apps/web`).
const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

const SCROLLING_CONTENT =
    /overflow-(?:y-)?(?:auto|scroll)|datePickerPopoverClassName|SearchableOptionList/;

const popoverFiles = walk('src')
    .filter((path) => path.endsWith('.tsx'))
    .map((path) => ({ path, source: readFileSync(path, 'utf8') }))
    .filter(({ source }) => /<Popover[\s>]/.test(source));

describe('a popover whose content scrolls', () => {
    it('is modal, so a dialog it opens in does not swallow the wheel', () => {
        const scrolling = popoverFiles.filter(({ source }) =>
            SCROLLING_CONTENT.test(source),
        );
        const nonModal = scrolling
            .filter(
                ({ source }) =>
                    source.match(/<Popover[\s>]/g)?.length !==
                    source.match(/<Popover\s+modal\b/g)?.length,
            )
            .map(({ path }) => path);

        assert.ok(scrolling.length >= 5, 'the scan found the known pickers');
        assert.deepEqual(nonModal, []);
    });
});
