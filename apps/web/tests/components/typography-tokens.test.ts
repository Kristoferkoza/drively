import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getMetricTileLabelClassName,
    getMetricTileValueClassName,
} from '@/components/metrics/metric-tile-styles';

// The `label` role has to exist as a token rather than an ad-hoc class, and
// web and mobile have to speak the same scale: the parity validator covers
// colours only. Paths are literal against the runner's cwd (`apps/web`).
const globalsCss = readFileSync('src/app/globals.css', 'utf8');
const layoutTsx = readFileSync('src/app/layout.tsx', 'utf8');
const mobileTokens = JSON.parse(
    readFileSync('../mobile/src/theme/tokens.json', 'utf8'),
) as {
    fontSize: Record<string, [string, { lineHeight: string }]>;
    fontFamily: Record<string, string[]>;
};

describe('the text-label role (an all-caps label)', () => {
    it('is declared as a token in globals.css with a full definition', () => {
        assert.match(globalsCss, /--text-label:\s*0\.625rem/);
        assert.match(globalsCss, /--text-label--line-height:\s*1\.5/);
        assert.match(globalsCss, /--text-label--letter-spacing:\s*0\.11em/);
        assert.match(globalsCss, /--text-label--font-weight:\s*700/);
    });

    it('has size parity in the mobile tokens.json', () => {
        // 0.625rem × 16 = 10px
        assert.equal(mobileTokens.fontSize.label[0], '10px');
        assert.equal(mobileTokens.fontSize.label[1].lineHeight, '15px');
    });
});

describe('font roles (name parity with mobile)', () => {
    it('web defines font-heading and font-body as role aliases', () => {
        assert.match(globalsCss, /--font-heading:\s*var\(--font-archivo\)/);
        assert.match(globalsCss, /--font-body:\s*var\(--font-manrope\)/);
    });

    it('mobile carries the same roles in tokens.json', () => {
        assert.ok(mobileTokens.fontFamily.heading[0].startsWith('Archivo'));
        assert.ok(mobileTokens.fontFamily.body[0].startsWith('Manrope'));
    });

    /*
     * The alias above is half a contract, and the half that was checked was the
     * half that was right. `--font-heading: var(--font-archivo)` passed for
     * months while `next/font` published the face as `--font-heading` instead,
     * so the alias overwrote the real value with an undefined one and Archivo
     * rendered nowhere in the product. Both halves are read from the source
     * now: whatever a role points at has to be a variable `layout.tsx` really
     * declares.
     */
    it('every face a role points at is published by next/font', () => {
        const declared = new Set(
            [...layoutTsx.matchAll(/variable:\s*'(--font-[a-z-]+)'/g)].map(
                (match) => match[1],
            ),
        );

        const referenced = [
            ...globalsCss.matchAll(
                /--font-(?:heading|body|roboto):\s*var\((--font-[a-z-]+)\)/g,
            ),
        ].map((match) => match[1]);

        assert.ok(
            referenced.length >= 2,
            'no role aliases found in globals.css',
        );

        for (const face of referenced) {
            assert.ok(
                declared.has(face),
                `globals.css reads ${face}, which layout.tsx never publishes (declared: ${[...declared].join(', ')})`,
            );
        }
    });
});

describe('MetricTile adopts the roles', () => {
    it('each variant label speaks in the text-label role', () => {
        for (const variant of [
            'card',
            'summary',
            'bordered',
            'inline',
        ] as const) {
            const className = getMetricTileLabelClassName(variant);
            assert.match(className, /font-heading/);
            assert.match(className, /text-label/);
            assert.match(className, /uppercase/);
        }
    });

    it('each variant value uses tabular figures', () => {
        for (const variant of [
            'card',
            'summary',
            'bordered',
            'inline',
        ] as const) {
            assert.match(getMetricTileValueClassName(variant), /tabular-nums/);
        }
    });
});
