import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getLearnerJourneyActiveStepId,
    getLearnerJourneyStepStatus,
    type LearnerJourneyCourseFacts,
} from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learner-journey-profile';

const courseFacts = (
    overrides: Partial<LearnerJourneyCourseFacts> = {},
): LearnerJourneyCourseFacts => ({
    theory: { done: 0, required: 30 },
    practice: { done: 0, required: 30 },
    exams: [],
    ...overrides,
});

const stateExam = (
    examType: 'THEORY' | 'PRACTICAL',
    status: 'SCHEDULED' | 'PASSED' | 'FAILED' | 'CANCELLED',
): LearnerJourneyCourseFacts['exams'][number] => ({
    examKind: 'STATE',
    examType,
    status,
});

describe('getLearnerJourneyActiveStepId', () => {
    it('starts at the beginning of the plan without a course', () => {
        assert.equal(getLearnerJourneyActiveStepId(null), 'goal');
    });

    it('sits on theory while theory is unfinished and no lesson has happened', () => {
        assert.equal(
            getLearnerJourneyActiveStepId(
                courseFacts({ theory: { done: 12, required: 30 } }),
            ),
            'theory',
        );
    });

    it('moves to practice once theory is complete or a lesson has happened', () => {
        assert.equal(
            getLearnerJourneyActiveStepId(
                courseFacts({ theory: { done: 30, required: 30 } }),
            ),
            'practice',
        );
        assert.equal(
            getLearnerJourneyActiveStepId(
                courseFacts({ practice: { done: 2, required: 30 } }),
            ),
            'practice',
        );
    });

    it('moves to the exam when both counters are closed', () => {
        assert.equal(
            getLearnerJourneyActiveStepId(
                courseFacts({
                    theory: { done: 30, required: 30 },
                    practice: { done: 30, required: 30 },
                }),
            ),
            'exam',
        );
    });

    it('lets a scheduled or failed state exam outrank the counters', () => {
        for (const status of ['SCHEDULED', 'FAILED'] as const) {
            assert.equal(
                getLearnerJourneyActiveStepId(
                    courseFacts({ exams: [stateExam('PRACTICAL', status)] }),
                ),
                'exam',
            );
        }
    });

    it('ends the road on a passed state practical exam', () => {
        assert.equal(
            getLearnerJourneyActiveStepId(
                courseFacts({
                    theory: { done: 1, required: 30 },
                    exams: [stateExam('PRACTICAL', 'PASSED')],
                }),
            ),
            'after-passing',
        );
    });

    it('ignores an internal exam, which is only the school checking', () => {
        assert.equal(
            getLearnerJourneyActiveStepId(
                courseFacts({
                    exams: [
                        {
                            examKind: 'INTERNAL',
                            examType: 'PRACTICAL',
                            status: 'PASSED',
                        },
                    ],
                }),
            ),
            'theory',
        );
    });
});

describe('getLearnerJourneyStepStatus', () => {
    it('returns completed for a step before the active one', () => {
        assert.equal(
            getLearnerJourneyStepStatus('goal', 'theory'),
            'completed',
        );
        assert.equal(
            getLearnerJourneyStepStatus('formalities', 'practice'),
            'completed',
        );
    });

    it('returns active for the active step', () => {
        assert.equal(getLearnerJourneyStepStatus('theory', 'theory'), 'active');
        assert.equal(getLearnerJourneyStepStatus('goal', 'goal'), 'active');
    });

    it('returns upcoming for a step after the active one', () => {
        assert.equal(getLearnerJourneyStepStatus('exam', 'theory'), 'upcoming');
        assert.equal(
            getLearnerJourneyStepStatus('after-passing', 'goal'),
            'upcoming',
        );
    });

    it('returns upcoming for unknown stepId values', () => {
        assert.equal(
            getLearnerJourneyStepStatus('unknown', 'theory'),
            'upcoming',
        );
        assert.equal(
            getLearnerJourneyStepStatus('theory', 'unknown'),
            'upcoming',
        );
    });
});
