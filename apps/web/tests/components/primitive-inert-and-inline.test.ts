import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { badgeVariants } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';

describe('badge stays in the inline flow', () => {
    it('is inline-flex, so text-align on its parent reaches it', () => {
        // Reported on 2026-08-31 on /profil/platnosci: the status chip sat on
        // the left of a right-aligned column while the date under it obeyed.
        // A block box ignores `text-align`; a chip belongs in the line of
        // content it annotates. Inside a flex container the browser blockifies
        // this back to `flex` on its own, so nothing else changes.
        const className = badgeVariants();

        assert.match(className, /(^|\s)inline-flex(\s|$)/);
        assert.doesNotMatch(className, /(^|\s)flex(\s|$)/);
    });
});

describe('outline buttons look disabled when they are', () => {
    for (const variant of ['outline', 'destructive-outline'] as const) {
        it(`${variant} does not keep its enabled fill and border`, () => {
            // Both carried `disabled:bg-transparent disabled:border-border`,
            // which is what they already look like enabled, so the only cue
            // was slightly dimmer text.
            const className = buttonVariants({ variant });

            assert.match(className, /disabled:bg-muted/);
            assert.doesNotMatch(className, /disabled:bg-transparent/);
            assert.doesNotMatch(className, /disabled:border-border/);
        });
    }
});
