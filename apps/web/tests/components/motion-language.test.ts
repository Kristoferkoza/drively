import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// L26-DS-05: język ruchu. Strażnik pilnuje, że reduced-motion oznacza pełne
// wyłączenie ruchu globalnie (także tw-animate-css), a animacje wejścia
// landingu pozostają za bramką no-preference. Ścieżka literalna względem
// cwd runnera (`apps/web`).
const globalsCss = readFileSync('src/app/globals.css', 'utf8');

describe('reduced motion = pełne wyłączenie', () => {
    it('globalna reguła zeruje animacje i przejścia', () => {
        const reduceBlock = globalsCss.slice(
            globalsCss.indexOf('@media (prefers-reduced-motion: reduce)'),
        );
        assert.ok(reduceBlock.length > 40, 'brak bloku reduce');
        assert.match(reduceBlock, /animation-duration:\s*0\.01ms !important/);
        assert.match(reduceBlock, /transition-duration:\s*0\.01ms !important/);
        assert.match(reduceBlock, /animation-iteration-count:\s*1 !important/);
    });

    it('wejścia landingu żyją tylko przy no-preference', () => {
        const noPreference = globalsCss.indexOf(
            '@media (prefers-reduced-motion: no-preference)',
        );
        const landingIn = globalsCss.indexOf('.animate-landing-in');
        assert.ok(noPreference > -1 && landingIn > noPreference);
    });

    it('role ruchu są zapisane przy regule', () => {
        assert.match(globalsCss, /Język ruchu \(L26-DS-05\)/);
        assert.match(globalsCss, /wejście/);
        assert.match(globalsCss, /potwierdzenie/);
    });
});
