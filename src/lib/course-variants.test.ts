import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    COURSE_VARIANT_FILTER_OPTIONS,
    COURSE_VARIANT_TYPE_OPTIONS,
    getCourseVariantTypeLabel,
} from './course-variants';

describe('course variant options', () => {
    it('keeps e-learning readable for API values but hides it from public filters', () => {
        assert.equal(getCourseVariantTypeLabel('E_LEARNING'), 'E-learning');
        assert.ok(
            COURSE_VARIANT_TYPE_OPTIONS.some(
                (option) => option.value === 'E_LEARNING',
            ),
        );
        assert.equal(
            COURSE_VARIANT_FILTER_OPTIONS.some(
                (option) => option.value === 'E_LEARNING',
            ),
            false,
        );
    });
});
