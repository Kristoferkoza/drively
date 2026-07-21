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

describe('formularz zainteresowania szkoły (L26-SUPPLY-01)', () => {
    it('przyjmuje kompletne zgłoszenie', () => {
        assert.equal(schoolLeadSchema.safeParse(VALID).success, true);
    });

    it('bez zgody na kontakt nie przechodzi', () => {
        const result = schoolLeadSchema.safeParse({
            ...VALID,
            contactConsent: false,
        });

        assert.equal(result.success, false);
    });

    it('miasto „inne" wymaga nazwy miasta', () => {
        const result = schoolLeadSchema.safeParse({ ...VALID, city: 'OTHER' });

        assert.equal(result.success, false);
        assert.equal(result.error?.issues[0]?.path[0], 'cityOther');
    });

    it('miasto „inne" z nazwą przechodzi', () => {
        const result = schoolLeadSchema.safeParse({
            ...VALID,
            city: 'OTHER',
            cityOther: 'Gdańsk',
        });

        assert.equal(result.success, true);
    });

    it('odrzuca telefon bez wystarczającej liczby cyfr', () => {
        const result = schoolLeadSchema.safeParse({
            ...VALID,
            phone: 'zadzwonimy',
        });

        assert.equal(result.success, false);
    });

    it('nieznane źródło degraduje do organicznego', () => {
        assert.equal(normalizeLeadSource('losowe'), 'ORGANIC');
        assert.equal(normalizeLeadSource(undefined), 'ORGANIC');
        assert.equal(normalizeLeadSource('referral'), 'REFERRAL');
    });

    it('zbiera zaznaczone zainteresowania w kolejności formularza', () => {
        assert.deepEqual(collectLeadInterests(VALID), [
            'MORE_STUDENTS',
            'ONLINE_PAYMENTS',
        ]);
    });

    it('brak zaznaczeń daje pustą listę', () => {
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
