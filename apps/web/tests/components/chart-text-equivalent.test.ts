import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * A chart is a picture, so its numbers must exist as text too: `ChartContainer` is
 * aria-hidden, which holds only while each chart has a table or a summary. Recharts also
 * makes the svg focusable, and the container hides its outline, hence `tabIndex={-1}`.
 */
const SRC = join(process.cwd(), 'src');

const walk = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, a repo-local tree, never a user-supplied path.
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

const read = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path from `walk`.
    readFileSync(file, 'utf8');

/**
 * Comments removed, because a comment explaining why a prop is absent mentions the
 * prop. The first version of this file failed on its own explanation.
 */
const withoutComments = (source: string): string =>
    source
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^[ \t]*\/\/.*$/gm, '');

const chartFiles = (): string[] =>
    walk(SRC).filter(
        (file) =>
            file.endsWith('.tsx') &&
            read(file).includes('<ChartContainer') &&
            !file.endsWith(join('ui', 'chart.tsx')),
    );

describe('a chart never carries the data on its own', () => {
    const files = chartFiles();

    it('finds the charts, so a silent zero cannot pass this file', () => {
        assert.ok(files.length >= 2, `found ${files.length} chart files`);
    });

    for (const file of files) {
        const name = file.slice(SRC.length + 1);

        it(`${name} renders a text equivalent next to the chart`, () => {
            const source = read(file);
            const hasTable = /<table|<Table\b/.test(source);
            assert.ok(
                hasTable,
                'a chart hidden from assistive technology needs its numbers as a table',
            );
        });

        /*
         * Recharts makes the svg focusable by default, and dropping `accessibilityLayer` does not
         * change that; inside an aria-hidden container it is a stop a screen reader cannot name.
         */
        it(`${name} takes every chart out of the tab order`, () => {
            const source = withoutComments(read(file));

            // Counted, not merely present: one `tabIndex={-1}` in a file with three charts proves nothing.
            const charts = (
                source.match(/<(?:Bar|Line|Area|Pie|Radar)Chart\b/g) ?? []
            ).length;
            const optedOut = (source.match(/tabIndex=\{-1\}/g) ?? []).length;

            assert.ok(charts > 0, 'no chart found; has the library changed?');
            assert.equal(
                optedOut,
                charts,
                `${charts} charts, ${optedOut} with tabIndex={-1}: Recharts defaults the svg to tabindex=0`,
            );
            assert.ok(
                !source.includes('accessibilityLayer'),
                'accessibilityLayer adds keyboard behaviour the table already covers',
            );
        });
    }

    it('the container still hides the picture from assistive technology', () => {
        const container = read(join(SRC, 'components', 'ui', 'chart.tsx'));
        assert.match(container, /aria-hidden="true"/);
    });
});
