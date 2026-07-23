import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getMetricTileLabelClassName,
    getMetricTileValueClassName,
} from '@/components/metrics/metric-tile-styles';

// L26-DS-02: skala typograficzna z jawnymi rolami. Strażnik pilnuje, że rola
// `label` istnieje jako token (nie klasa ad hoc) i że web i mobile mówią tą
// samą skalą — walidator parytetu (DS-08) pokrywa wyłącznie kolory.
// Ścieżki literalne względem cwd runnera (`apps/web`).
const globalsCss = readFileSync('src/app/globals.css', 'utf8');
const mobileTokens = JSON.parse(
    readFileSync('../mobile/src/theme/tokens.json', 'utf8'),
) as {
    fontSize: Record<string, [string, { lineHeight: string }]>;
    fontFamily: Record<string, string[]>;
};

describe('rola text-label (etykieta wersalikami)', () => {
    it('jest zapisana jako token w globals.css z pełną definicją', () => {
        assert.match(globalsCss, /--text-label:\s*0\.625rem/);
        assert.match(globalsCss, /--text-label--line-height:\s*1\.5/);
        assert.match(globalsCss, /--text-label--letter-spacing:\s*0\.11em/);
        assert.match(globalsCss, /--text-label--font-weight:\s*700/);
    });

    it('ma parytet rozmiaru w mobile tokens.json', () => {
        // 0.625rem × 16 = 10px
        assert.equal(mobileTokens.fontSize.label[0], '10px');
        assert.equal(mobileTokens.fontSize.label[1].lineHeight, '15px');
    });
});

describe('role krojów (parytet nazw z mobile)', () => {
    it('web definiuje font-heading i font-body jako aliasy ról', () => {
        assert.match(globalsCss, /--font-heading:\s*var\(--font-archivo\)/);
        assert.match(globalsCss, /--font-body:\s*var\(--font-manrope\)/);
    });

    it('mobile ma te same role w tokens.json', () => {
        assert.ok(mobileTokens.fontFamily.heading[0].startsWith('Archivo'));
        assert.ok(mobileTokens.fontFamily.body[0].startsWith('Manrope'));
    });
});

describe('MetricTile adoptuje role', () => {
    it('etykieta każdego wariantu mówi rolą text-label', () => {
        for (const variant of [
            'card',
            'summary',
            'bordered',
            'soft',
            'centered',
            'inline',
        ] as const) {
            const className = getMetricTileLabelClassName(variant);
            assert.match(className, /font-heading/);
            assert.match(className, /text-label/);
            assert.match(className, /uppercase/);
        }
    });

    it('wartość każdego wariantu ma cyfry tabelaryczne', () => {
        for (const variant of [
            'card',
            'summary',
            'bordered',
            'soft',
            'centered',
            'inline',
        ] as const) {
            assert.match(getMetricTileValueClassName(variant), /tabular-nums/);
        }
    });
});
