import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    collectLeadInterests,
    normalizeLeadSource,
    schoolLeadSchema,
} from '@/app/(public)/dla-szkol-jazdy/lib/schemas';

const VALID = {
    schoolName: 'OSK Prawko Plus',
    city: 'WARSAW',
    cityOther: '',
    contactName: 'Anna Kowalska',
    phone: '600 700 800',
    email: 'kontakt@prawkoplus.pl',
    instructorCount: 'SMALL',
    interestMoreStudents: true,
    interestSchoolSystem: false,
    interestOnlinePayments: true,
    interestOther: false,
    contactConsent: true,
    marketingConsent: false,
};

describe('school interest form (L26-SUPPLY-01)', () => {
    it('accepts a complete submission', () => {
        assert.equal(schoolLeadSchema.safeParse(VALID).success, true);
    });

    it('does not pass without the contact consent', () => {
        const result = schoolLeadSchema.safeParse({
            ...VALID,
            contactConsent: false,
        });

        assert.equal(result.success, false);
    });

    it('the "other" city requires a city name', () => {
        const result = schoolLeadSchema.safeParse({ ...VALID, city: 'OTHER' });

        assert.equal(result.success, false);
        assert.equal(result.error?.issues[0]?.path[0], 'cityOther');
    });

    it('the "other" city passes once it carries a name', () => {
        const result = schoolLeadSchema.safeParse({
            ...VALID,
            city: 'OTHER',
            cityOther: 'Gdańsk',
        });

        assert.equal(result.success, true);
    });

    it('rejects a phone number with too few digits', () => {
        const result = schoolLeadSchema.safeParse({
            ...VALID,
            phone: 'zadzwonimy',
        });

        assert.equal(result.success, false);
    });

    it('an unknown source degrades to organic', () => {
        assert.equal(normalizeLeadSource('losowe'), 'ORGANIC');
        assert.equal(normalizeLeadSource(undefined), 'ORGANIC');
        assert.equal(normalizeLeadSource('referral'), 'REFERRAL');
    });

    it('collects the ticked interests in form order', () => {
        assert.deepEqual(collectLeadInterests(VALID), [
            'MORE_STUDENTS',
            'ONLINE_PAYMENTS',
        ]);
    });

    it('no ticks gives an empty list', () => {
        assert.deepEqual(
            collectLeadInterests({
                interestMoreStudents: false,
                interestSchoolSystem: false,
                interestOnlinePayments: false,
                interestOther: false,
            }),
            [],
        );
    });
});
