import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatTheoryHoursWithFirstAid } from '@/lib/course-first-aid-hours';

describe('formatTheoryHoursWithFirstAid', () => {
    // QA-WEB-086: the offer and checkout screens name the first aid hours
    // already folded into the advertised theory total (§ 9 ust. 1 pkt 1), so
    // a buyer sees the full scope before paying instead of meeting it for the
    // first time on a post-purchase progress bar.
    it('names the first aid hours folded into the theory total', () => {
        assert.equal(
            formatTheoryHoursWithFirstAid(30, 4),
            '30 godz. teorii (w tym 4 godz. pierwszej pomocy)',
        );
    });

    it('omits the breakdown when the category has no legal first aid minimum', () => {
        // Cat. C/D (recognised from cat. B) and trailer categories (no
        // statutory theory minimum at all) both carry 0.
        assert.equal(formatTheoryHoursWithFirstAid(20, 0), '20 godz. teorii');
    });
});
