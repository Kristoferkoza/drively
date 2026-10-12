import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getCourseOfferDefaultFormValues } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/components/course-offer-defaults';
import { courseOfferFormSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/lib/schemas';
import type { LicenseCategory } from '@/lib/category';

const category = (
    code: string,
    minimumTheoryHours: number,
    minimumPracticeHours: number,
) =>
    ({
        code,
        minimumTheoryHours,
        minimumPracticeHours,
    }) as LicenseCategory;

const CATEGORIES = [category('B', 30, 30), category('D', 20, 60)];

describe('a new course offer', () => {
    it('starts with no price and the B minimum hours', () => {
        const values = getCourseOfferDefaultFormValues('osk', CATEGORIES);

        assert.equal(values.basePrice, '');
        assert.equal(values.category, 'B');
        assert.equal(values.theoryHours, 30);
        assert.equal(values.practiceHours, 30);
    });

    it('refuses an empty or zero price', () => {
        const parse = (basePrice: string) =>
            courseOfferFormSchema.safeParse({
                schoolSlug: 'osk',
                category: 'B',
                name: 'Kurs podstawowy',
                basePrice,
                theoryHours: '30',
                practiceHours: '30',
            });

        const empty = parse('');
        assert.equal(empty.success, false);
        assert.ok(
            JSON.stringify(empty.error?.issues).includes(
                'Podaj cenę większą od 0 zł.',
            ),
        );
        assert.equal(parse('0').success, false);
        assert.equal(parse('3300').success, true);
    });
});
