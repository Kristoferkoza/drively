import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    COURSE_VARIANT_TYPE_OPTIONS,
    getCourseVariantTypeLabel,
} from '@/lib/course-variants';

describe('course variant options', () => {
    // One list now serves both the school's offer form and the search filter,
    // so this single assertion covers what used to need one per copy.
    it('does not expose e-learning as a course variant', () => {
        assert.equal(getCourseVariantTypeLabel('E_LEARNING'), 'E_LEARNING');
        assert.equal(
            COURSE_VARIANT_TYPE_OPTIONS.some(
                (option) => option.value === 'E_LEARNING',
            ),
            false,
        );
    });
});
