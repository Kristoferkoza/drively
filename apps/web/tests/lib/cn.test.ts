import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { cn } from '@/lib/cn';

describe('cn with our own font sizes', () => {
    it('keeps the label size beside a text colour', () => {
        assert.equal(
            cn('font-heading text-label text-muted-foreground uppercase'),
            'font-heading text-label text-muted-foreground uppercase',
        );
        assert.equal(cn('text-xxs', 'text-primary'), 'text-xxs text-primary');
    });

    it('still lets a later size replace an earlier one', () => {
        assert.equal(cn('text-sm', 'text-label'), 'text-label');
        assert.equal(cn('text-label', 'text-xs'), 'text-xs');
    });
});
