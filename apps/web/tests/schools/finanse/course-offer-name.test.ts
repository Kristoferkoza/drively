import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseOfferFormSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/lib/schemas';

const offer = (name: string) => ({
    schoolSlug: 'osk-test',
    category: 'B',
    name,
    basePrice: '3300',
    theoryHours: '30',
    practiceHours: '30',
    seatCapacity: '',
});

describe('courseOfferFormSchema', () => {
    it('refuses an offer without a name, blank or spaces only', () => {
        for (const name of ['', '   ']) {
            const parsed = courseOfferFormSchema.safeParse(offer(name));
            assert.equal(parsed.success, false, JSON.stringify(name));
            assert.equal(
                parsed.error?.issues[0]?.message,
                'Podaj nazwę oferty.',
            );
        }
    });

    it('accepts a named offer and trims the name', () => {
        const parsed = courseOfferFormSchema.safeParse(
            offer('  Kurs podstawowy  '),
        );

        assert.equal(parsed.success, true);
        assert.equal(parsed.data?.name, 'Kurs podstawowy');
    });
});
