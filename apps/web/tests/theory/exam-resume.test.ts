import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getExamResumeLabel,
    getRequestedExamSessionId,
    withResumedExamSession,
} from '@/app/(dashboard)/teoria/lib/exam-start';

const SESSION_ID = '6f1c1e9a-1b2c-4d3e-8f4a-5b6c7d8e9f00';

describe('resuming a mock exam', () => {
    it('names the question the learner is on and the time left as mm:ss', () => {
        assert.equal(
            getExamResumeLabel({
                sessionId: SESSION_ID,
                currentIndex: 4,
                totalQuestions: 32,
                remainingSeconds: 1203,
            }),
            'Wznów egzamin (pytanie 5 z 32, zostało 20:03)',
        );
    });

    it('carries the attempt in the exam address and reads it back', () => {
        const href = withResumedExamSession(
            '/teoria/egzamin-probny?kategoria=B',
            SESSION_ID,
        );

        assert.equal(
            href,
            `/teoria/egzamin-probny?kategoria=B&podejscie=${SESSION_ID}`,
        );
        assert.equal(
            getRequestedExamSessionId({
                kategoria: 'B',
                podejscie: SESSION_ID,
            }),
            SESSION_ID,
        );
        assert.equal(getRequestedExamSessionId({ kategoria: 'B' }), null);
    });
});
