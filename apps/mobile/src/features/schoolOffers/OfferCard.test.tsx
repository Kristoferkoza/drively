import { renderWithProviders, screen } from '@/test';

import { OfferCard } from './OfferCard';
import { type SchoolOffer } from './api';

const offer = (overrides: Partial<SchoolOffer> = {}): SchoolOffer => ({
    uuid: 'o-1',
    name: 'Kurs B',
    category: 'B',
    categoryName: 'Kategoria B',
    basePrice: 4800,
    theoryHours: 30,
    practiceHours: 30,
    installmentsAvailable: true,
    isActive: true,
    acceptsEnrollments: true,
    priceSource: 'PRICE_LIST',
    priceSourceLabel: 'Cennik szkoły',
    nextCourseStart: null,
    verifiedAt: null,
    verifiedByName: '',
    isVerified: true,
    isComparable: true,
    scopeItems: [],
    ...overrides,
});

describe('OfferCard', () => {
    // QA-MOBILE-021: the card used to run `basePrice` through the payment
    // module's minor-unit formatter and show "48,00 zł" for a 4800 zł course,
    // a hundredfold understatement matching the web panel's own reading of
    // the same field.
    it('shows the offer price at its real zloty scale, not divided by 100', () => {
        renderWithProviders(<OfferCard offer={offer({ basePrice: 4800 })} />);

        expect(screen.getByText('4 800,00 zł')).toBeTruthy();
        expect(screen.queryByText('48,00 zł')).toBeNull();
    });
});
