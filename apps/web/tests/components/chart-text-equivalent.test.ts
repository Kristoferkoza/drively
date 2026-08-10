import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * A chart is a picture, so its numbers have to exist as text somewhere else.
 *
 * `ChartContainer` carries `aria-hidden`, which is the honest thing for an svg
 * whose accessible name would otherwise be every axis tick glued together. That
 * only holds while each chart is paired with a table or a written summary, so this
 * file is the other half of that bargain: hide the picture, keep the data.
 *
 * The review of 2026-08-08 measured what happens without it. Three charts on
 * `/analityka` took keyboard focus, showed no focus ring, and announced themselves
 * as "2026-052026-062026-072026-08050100150200".
 *
 * Two causes, and the first guess was wrong. Removing `accessibilityLayer` changed
 * nothing: Recharts puts `tabindex="0"` and `role="application"` on the svg by
 * default, so each chart has to opt out with `tabIndex={-1}`. The invisible half
 * came from `ChartContainer` itself, whose class list sets `outline-hidden` on
 * `.recharts-surface`, which is precisely the element receiving the focus.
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
         * Recharts puts `tabindex="0"` and `role="application"` on the svg by
         * default, so opting out is explicit work at every call site. Measured, not
         * assumed: dropping `accessibilityLayer` changed nothing, the stop stayed.
         * And since the container is `aria-hidden`, leaving it focusable is worse
         * than untidy, it is a stop the keyboard reaches and the screen reader
         * cannot name.
         */
        it(`${name} takes every chart out of the tab order`, () => {
            const source = withoutComments(read(file));

            // Counted, not merely present. The first version of this assertion
            // only asked whether the file mentioned `tabIndex={-1}` anywhere, so
            // it passed while a third chart in the same file, "Gdzie stoją
            // kursanci", was still focusable.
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
