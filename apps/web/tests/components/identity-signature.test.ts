import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { signTileVariants } from '@/components/brand/SignTile';
import { cardVariants } from '@/components/ui/card';

// L26-DS-03: the signature motif. This guard pins the card grammar (radius
// shrinking inward, no shadow, marker colour from tokens) and the fact that the
// accent carries colour rather than glow. Path is literal, relative to the
// runner cwd (`apps/web`).
const globalsCss = readFileSync('src/app/globals.css', 'utf8');

describe('card grammar', () => {
    // Owner audit (phase 7, note 2): the 4px corner read as a square and was
    // rejected. The card takes the base --radius-lg token (16px), exactly as
    // the approved mockups draw it.
    it('gives a section surface the base radius and no shadow', () => {
        const base = cardVariants({});
        assert.match(base, /rounded-lg/);
        assert.doesNotMatch(base, /shadow-(?:sm|md|lg)/);
    });

    it('stops a card nested inside a card from being a card', () => {
        const base = cardVariants({});
        assert.match(base, /\[\[data-slot=card\]_&\]:rounded-none/);
        assert.match(base, /\[\[data-slot=card\]_&\]:bg-transparent/);
        assert.match(base, /\[\[data-slot=card\]_&\]:border-x-0/);
    });

    it('keeps the section marker opt-in and colour-only', () => {
        const marked = cardVariants({ marker: true });
        assert.match(marked, /before:bg-marker/);
        assert.doesNotMatch(cardVariants({}), /before:bg-marker/);
        // Owner decision of 2026-07-27: no glow around the accent.
        assert.doesNotMatch(marked, /accent-glow/);
    });

    it('keeps the marker static, so reduced motion changes nothing', () => {
        assert.doesNotMatch(cardVariants({ marker: true }), /animate/);
    });

    it('builds no hierarchy from shadow or lift in the interactive variant', () => {
        const interactive = cardVariants({ variant: 'interactive' });
        assert.doesNotMatch(interactive, /shadow/);
        assert.doesNotMatch(interactive, /translate/);
    });
});

describe('SignTile', () => {
    it('renders solid as a flat sign, with no glow and no shadow', () => {
        const solid = signTileVariants({ variant: 'solid' });
        assert.match(solid, /bg-blue-600/);
        assert.doesNotMatch(solid, /accent-glow/);
        assert.doesNotMatch(solid, /shadow-/);
    });

    it('keeps soft and onInk from scattering light across the screen', () => {
        assert.doesNotMatch(
            signTileVariants({ variant: 'soft' }),
            /accent-glow/,
        );
        assert.doesNotMatch(
            signTileVariants({ variant: 'onInk' }),
            /accent-glow/,
        );
    });

    it('does not animate the tile on its own', () => {
        assert.doesNotMatch(signTileVariants({ variant: 'solid' }), /animate/);
    });
});

describe('theme tokens in globals.css', () => {
    it('defines the marker in both themes and lifts it in dark', () => {
        assert.match(globalsCss, /--marker:\s*var\(--blue-600\)/);
        assert.match(globalsCss, /--marker:\s*oklch\(0\.68 0\.145 254\.4\)/);
    });

    it('leaves no glow token in any theme or component', () => {
        // Owner decision of 2026-07-27: the accent carries colour and
        // contrast, not blurred light. The token is gone, so no component has
        // anything to reference.
        assert.doesNotMatch(globalsCss, /--accent-glow/);
    });

    it('maps the marker onto a Tailwind colour (bg-marker)', () => {
        assert.match(globalsCss, /--color-marker:\s*var\(--marker\)/);
    });
});
