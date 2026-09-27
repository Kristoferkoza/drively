import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { badgeVariants } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';

describe('badge stays in the inline flow', () => {
    it('is inline-flex, so text-align on its parent reaches it', () => {
        // A block box ignores `text-align`, so a chip is inline, part of the line it annotates;
        // inside a flex container the browser blockifies it back on its own.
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
