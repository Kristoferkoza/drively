import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getPreferredLessonDurationLabel,
    isPreferredLessonDurationMinutes,
    preferredLessonDurationFieldSchema,
    preferredLessonDurationOptions,
} from '@/lib/lesson/preferred-lesson-duration';

describe('preferred lesson duration helpers', () => {
    it('allows only slot durations used by the school calendar generator', () => {
        assert.equal(isPreferredLessonDurationMinutes(60), true);
        assert.equal(isPreferredLessonDurationMinutes(90), true);
        assert.equal(isPreferredLessonDurationMinutes(120), true);
        assert.equal(isPreferredLessonDurationMinutes(45), false);
    });

    it('keeps select labels aligned with persisted durations', () => {
        assert.deepEqual(preferredLessonDurationOptions, [
            { value: '60', label: '60 minut' },
            { value: '90', label: '90 minut' },
            { value: '120', label: '120 minut' },
        ]);
        assert.equal(getPreferredLessonDurationLabel(90), '90 minut');
    });

    it('accepts only the exact option text from a form', () => {
        for (const value of ['60', '90', '120']) {
            assert.equal(
                preferredLessonDurationFieldSchema.safeParse(value).success,
                true,
            );
        }
        for (const value of ['090', ' 90', '90.0', '9e1', '0x5A', '45']) {
            assert.equal(
                preferredLessonDurationFieldSchema.safeParse(value).success,
                false,
            );
        }
    });
});
