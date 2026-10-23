import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getAvailableCourseTheoryOptions,
    getCourseTheoryOptionChoices,
    getSelectedCourseTheoryOption,
} from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/course-theory-selection';
import type { CourseTheoryOption } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/schemas';

const options: CourseTheoryOption[] = [
    {
        uuid: '11111111-1111-4111-8111-111111111111',
        mode: 'ONLINE',
        name: 'Teoria zdalna',
        description: '',
        priceDelta: 0,
        isDefault: true,
    },
    {
        uuid: '22222222-2222-4222-8222-222222222222',
        mode: 'ON_SITE',
        name: 'Teoria stacjonarna',
        description: '',
        priceDelta: 200,
        isDefault: false,
    },
];

describe('course theory selection', () => {
    it('shows available choices first and keeps stationary theory before online theory', () => {
        assert.deepEqual(
            getCourseTheoryOptionChoices(options, 30).map((option) => ({
                mode: option.mode,
                isAvailable: option.isAvailable,
                unavailableReason: option.unavailableReason,
            })),
            [
                {
                    mode: 'ON_SITE',
                    isAvailable: true,
                    unavailableReason: null,
                },
                {
                    mode: 'ONLINE',
                    isAvailable: true,
                    unavailableReason: null,
                },
                {
                    mode: 'NONE',
                    isAvailable: false,
                    unavailableReason:
                        'Wybrany wariant kursu zawiera obowiązkowe godziny teorii.',
                },
            ],
        );
    });

    it('keeps available options before unavailable options', () => {
        assert.deepEqual(
            getCourseTheoryOptionChoices(options.slice(0, 1), 30).map(
                (option) => ({
                    mode: option.mode,
                    isAvailable: option.isAvailable,
                    unavailableReason: option.unavailableReason,
                }),
            ),
            [
                {
                    mode: 'ONLINE',
                    isAvailable: true,
                    unavailableReason: null,
                },
                {
                    mode: 'ON_SITE',
                    isAvailable: false,
                    unavailableReason:
                        'Ta szkoła nie oferuje tej formy realizacji zajęć teoretycznych.',
                },
                {
                    mode: 'NONE',
                    isAvailable: false,
                    unavailableReason:
                        'Wybrany wariant kursu zawiera obowiązkowe godziny teorii.',
                },
            ],
        );
    });

    it('returns only no-theory option for practice-only variants', () => {
        assert.deepEqual(getAvailableCourseTheoryOptions(options, 0), [
            {
                mode: 'NONE',
                name: 'Brak teorii',
                description: 'Ten wariant nie obejmuje zajęć teoretycznych.',
                priceDelta: 0,
                isDefault: true,
            },
        ]);
    });

    it('shows no-theory first for practice-only variants', () => {
        assert.deepEqual(
            getCourseTheoryOptionChoices(options, 0).map((option) => ({
                mode: option.mode,
                isAvailable: option.isAvailable,
            })),
            [
                { mode: 'NONE', isAvailable: true },
                { mode: 'ON_SITE', isAvailable: false },
                { mode: 'ONLINE', isAvailable: false },
            ],
        );
    });

    it('disables no-theory mode for variants with theory hours', () => {
        assert.equal(
            getSelectedCourseTheoryOption(options, 30, 'NONE').mode,
            'ONLINE',
        );
    });

    it('uses selected theory mode price delta', () => {
        assert.equal(
            getSelectedCourseTheoryOption(options, 30, 'ON_SITE').priceDelta,
            200,
        );
    });
});
