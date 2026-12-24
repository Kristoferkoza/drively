import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Reduced motion means motion off everywhere, tw-animate-css included, while
// the landing's entrance animations stay behind the no-preference gate.
const globalsCss = readFileSync('src/app/globals.css', 'utf8');
const landingCss = readFileSync(
    'src/app/(landing)/components/landing.module.css',
    'utf8',
);

describe('reduced motion switches motion off entirely', () => {
    it('the global rule zeroes animations and transitions', () => {
        const reduceBlock = globalsCss.slice(
            globalsCss.indexOf('@media (prefers-reduced-motion: reduce)'),
        );
        assert.ok(reduceBlock.length > 40, 'brak bloku reduce');
        assert.match(reduceBlock, /animation-duration:\s*0\.01ms !important/);
        assert.match(reduceBlock, /transition-duration:\s*0\.01ms !important/);
        assert.match(reduceBlock, /animation-iteration-count:\s*1 !important/);
    });

    it('landing entrances only run under no-preference', () => {
        const noPreference = landingCss.indexOf(
            '@media (prefers-reduced-motion: no-preference)',
        );
        const firstAnimation = landingCss.indexOf('animation:');
        assert.ok(noPreference > -1 && firstAnimation > noPreference);
    });

    it('the motion roles are documented next to the rule', () => {
        assert.match(globalsCss, /Język ruchu \(L26-DS-05\)/);
        assert.match(globalsCss, /wejście/);
        assert.match(globalsCss, /potwierdzenie/);
    });
});
