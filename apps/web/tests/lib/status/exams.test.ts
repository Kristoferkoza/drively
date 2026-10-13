import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
} from '@/lib/status/exams';

describe('exam status badge', () => {
    it('marks a cancelled exam with the warning badge', () => {
        assert.equal(getCourseExamStatusLabel('CANCELLED'), 'Odwołany');
        assert.equal(getCourseExamStatusVariant('CANCELLED'), 'warning');
    });

    it('keeps the other statuses on their badges', () => {
        assert.equal(getCourseExamStatusVariant('SCHEDULED'), 'pending');
        assert.equal(getCourseExamStatusVariant('PASSED'), 'success');
        assert.equal(getCourseExamStatusVariant('FAILED'), 'destructive');
    });
});
