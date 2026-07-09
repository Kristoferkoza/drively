import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    COURSE_VARIANT_FILTER_OPTIONS,
    COURSE_VARIANT_TYPE_OPTIONS,
    getCourseVariantTypeLabel,
} from '@/lib/course-variants';

describe('course variant options', () => {
    it('does not expose e-learning as a course variant', () => {
        assert.equal(getCourseVariantTypeLabel('E_LEARNING'), 'E_LEARNING');
        assert.equal(
            COURSE_VARIANT_TYPE_OPTIONS.some(
                (option) => option.value === 'E_LEARNING',
            ),
            false,
        );
        assert.equal(
            COURSE_VARIANT_FILTER_OPTIONS.some(
                (option) => option.value === 'E_LEARNING',
            ),
            false,
        );
    });
});
