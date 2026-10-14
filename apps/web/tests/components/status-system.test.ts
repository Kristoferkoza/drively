import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    CheckCircle2,
    CircleXIcon,
    ClockIcon,
    TriangleAlertIcon,
} from 'lucide-react';

import { BADGE_VARIANT_ICON, badgeVariants } from '@/components/ui/badge';

// The same tone carries the same glyph on web and mobile: this pins the glyph semantics
// (warning is a triangle, not an "i" in a circle) and the badge typography.

describe('status tone glyph map', () => {
    it('gives every status tone a glyph with the right semantics', () => {
        assert.equal(BADGE_VARIANT_ICON.success, CheckCircle2);
        assert.equal(BADGE_VARIANT_ICON.warning, TriangleAlertIcon);
        assert.equal(BADGE_VARIANT_ICON.destructive, CircleXIcon);
        assert.equal(BADGE_VARIANT_ICON.pending, ClockIcon);
    });

    it('leaves neutral tones without a glyph', () => {
        assert.equal(BADGE_VARIANT_ICON.default, undefined);
        assert.equal(BADGE_VARIANT_ICON.primary, undefined);
    });
});

describe('badge speaks in sentence case, not in caps', () => {
    it('sets 12px text and the radius-md corner without shouting', () => {
        const base = badgeVariants({});
        assert.match(base, /font-heading/);
        assert.match(base, /text-xs/);
        assert.match(base, /rounded-md/);
        // Owner audit (phase 7, note 1): caps on badges were rejected, and the
        // approved mockups draw them in sentence case. The uppercase text-label
        // role stays with section labels.
        assert.doesNotMatch(base, /uppercase/);
        assert.doesNotMatch(base, /text-label/);
    });

    it('keeps the background and text pairs of status variants', () => {
        assert.match(badgeVariants({ variant: 'destructive' }), /danger-text/);
        assert.match(badgeVariants({ variant: 'pending' }), /info-text/);
        assert.match(badgeVariants({ variant: 'warning' }), /warning-text/);
        assert.match(badgeVariants({ variant: 'success' }), /success-text/);
    });

    it('tints the status tones instead of filling them', () => {
        // A filled "in order" badge shouted over a pale "overdue" one beside it.
        for (const variant of [
            'success',
            'destructive',
            'pending',
            'warning',
        ] as const) {
            const classes = badgeVariants({ variant });
            assert.match(classes, /bg-\w+-\d+\/\d+/);
            assert.doesNotMatch(classes, /!text-/);
        }
    });
});
