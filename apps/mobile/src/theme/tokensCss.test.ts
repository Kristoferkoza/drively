import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import tokens from './tokens.json';

// The palette is written twice: `tailwind.config.js` maps every semantic colour
// through `global.css`, so a `text-warning` class never reads `tokens.json`,
// while the hex in `tokens.json` reaches the screen only through props that
// take no class. A contrast fix once raised `tokens.json` alone, the gate went
// green, and every screen kept rendering the failing colour. This reads both.
const css = readFileSync(join(__dirname, '..', '..', 'global.css'), 'utf8');

/** `#B91C1C` -> `185 28 28`, the space-separated channel triplet CSS wants. */
function toChannels(hex: string): string {
    const value = hex.replace('#', '');
    const full =
        value.length === 3
            ? value
                  .split('')
                  .map((c) => c + c)
                  .join('')
            : value;
    return [0, 2, 4]
        .map((offset) => parseInt(full.slice(offset, offset + 2), 16))
        .join(' ');
}

/** The `--color-*` declarations inside one selector block. */
function readBlock(selector: string): Record<string, string> {
    const start = css.indexOf(selector);
    if (start === -1) throw new Error(`No ${selector} block in global.css`);
    const body = css.slice(start, css.indexOf('}', start));

    return Object.fromEntries(
        [...body.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(
            ([, key, value]) => [key, value.trim()],
        ),
    );
}

describe('the palette written in two files', () => {
    const cases = [
        ['light', ':root {', tokens.colors],
        ['dark', '.dark:root {', tokens.colorsDark],
    ] as const;

    it.each(cases)(
        'renders the same %s colour through a class as through a prop',
        (_scheme, selector, palette) => {
            const declared = readBlock(selector);

            const drifted = Object.entries(palette)
                .filter(
                    ([key, hex]) => declared[key] !== toChannels(hex as string),
                )
                .map(
                    ([key, hex]) =>
                        `--color-${key}: ${declared[key] ?? '<missing>'} but tokens.json says ${hex} (${toChannels(hex as string)})`,
                );

            expect(drifted).toEqual([]);
        },
    );

    it.each(cases)(
        'declares no %s channel that no token names',
        (_scheme, selector, palette) => {
            // The other direction: a variable left behind after a token was
            // renamed still resolves, so the class keeps working and nothing
            // ever points at the dead declaration.
            const orphans = Object.keys(readBlock(selector)).filter(
                (key) => !(key in palette),
            );

            expect(orphans).toEqual([]);
        },
    );
});
