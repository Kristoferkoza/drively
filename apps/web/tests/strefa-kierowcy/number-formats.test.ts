import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatModerationReviewTime } from '@/app/(dashboard)/strefa-kierowcy/components/moderation-stats/moderation-stats-helpers';

describe('formatModerationReviewTime', () => {
    it('keeps the existing hour thresholds', () => {
        assert.equal(formatModerationReviewTime(null), 'Brak danych');
        assert.equal(formatModerationReviewTime(0.5), 'poniżej 1 godz.');
        assert.equal(formatModerationReviewTime(36), '36 godz.');
    });

    it('shows days with correct plural inflection above 48 h', () => {
        assert.equal(formatModerationReviewTime(586.1), '24 dni');
        assert.equal(formatModerationReviewTime(48), '2 dni');
        assert.equal(formatModerationReviewTime(26 * 24), '26 dni');
    });
});
