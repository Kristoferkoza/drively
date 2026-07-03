import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatModerationReviewTime } from '@/app/(dashboard)/strefa-kierowcy/components/moderation-stats/moderationStatsHelpers';
import { getDriverZoneMaterialPriceSummary } from '@/app/(dashboard)/strefa-kierowcy/lib/utils/prices';

// Intl z locale pl-PL uzywa niełamliwej spacji przed symbolem waluty.
const normalize = (value: string) => value.replace(/ /g, ' ');

describe('getDriverZoneMaterialPriceSummary', () => {
    it('formatuje pelne kwoty bez groszy w formacie polskim', () => {
        const summary = getDriverZoneMaterialPriceSummary({
            priceType: 'PAID',
            priceTypeLabel: 'Płatny',
            priceAmount: 79,
            priceCurrency: 'PLN',
        });

        assert.equal(normalize(summary), 'Płatny · 79 zł');
    });

    it('pokazuje grosze tylko dla kwot niecalkowitych', () => {
        const summary = getDriverZoneMaterialPriceSummary({
            priceType: 'FREEMIUM',
            priceTypeLabel: 'Freemium',
            priceAmount: 19.5,
            priceCurrency: 'PLN',
        });

        assert.equal(normalize(summary), 'Freemium · 19,50 zł');
    });

    it('zachowuje dotychczasowe sciezki: darmowy i brak kwoty', () => {
        assert.equal(
            getDriverZoneMaterialPriceSummary({
                priceType: 'FREE',
                priceTypeLabel: 'Darmowy',
                priceAmount: null,
                priceCurrency: '',
            }),
            'Darmowy',
        );
        assert.equal(
            getDriverZoneMaterialPriceSummary({
                priceType: 'PAID',
                priceTypeLabel: 'Płatny',
                priceAmount: null,
                priceCurrency: 'PLN',
            }),
            'Płatny',
        );
    });
});

describe('formatModerationReviewTime', () => {
    it('zachowuje dotychczasowe progi godzinowe', () => {
        assert.equal(formatModerationReviewTime(null), 'Brak danych');
        assert.equal(formatModerationReviewTime(0.5), 'poniżej 1 h');
        assert.equal(formatModerationReviewTime(36), '36 h');
    });

    it('powyzej 48 h pokazuje dni z poprawna odmiana', () => {
        assert.equal(formatModerationReviewTime(586.1), '24 dni');
        assert.equal(formatModerationReviewTime(48), '2 dni');
        assert.equal(formatModerationReviewTime(26 * 24), '26 dni');
    });
});
