import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    FREE_EXAM_ATTEMPTS_PER_DAY,
    MOCK_EXAM_FORMS,
    formatFreeExamAttempts,
} from '@/lib/theory-exam-facts';

// Literal path relative to the runner's cwd (`apps/web`).
const backendConstants = readFileSync(
    '../backend/apps/payments/constants.py',
    'utf8',
);

describe('the free mock exam limit on pages without a session', () => {
    it('matches the backend constant', () => {
        const backend = /^FREE_THEORY_EXAM_ATTEMPTS_PER_DAY = (\d+)$/m.exec(
            backendConstants,
        )?.[1];

        assert.equal(Number(backend), FREE_EXAM_ATTEMPTS_PER_DAY);
    });

    it('spells out a single exam the way the copy reads', () => {
        assert.equal(
            formatFreeExamAttempts(MOCK_EXAM_FORMS),
            'jeden egzamin próbny',
        );
    });
});
