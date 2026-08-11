import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getLearnerJourneyChecklist,
    getLearnerJourneyChecklistSummary,
    getLearnerJourneyProfile,
    getLearnerJourneyStepStatus,
    type LearnerJourneyCourseFacts,
} from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyProfile';
import { getRecommendedActions } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyRecommendations';

const courseFacts = (
    overrides: Partial<LearnerJourneyCourseFacts> = {},
): LearnerJourneyCourseFacts => ({
    category: 'B',
    city: 'Warszawa',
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

describe('getLearnerJourneyProfile', () => {
    it('starts at the beginning of the plan without a course', () => {
        const profile = getLearnerJourneyProfile(null);

        assert.equal(profile.activeStepId, 'goal');
        assert.equal(profile.sourceBadge, 'Plan bez konta');
        assert.equal(profile.statusItems[3]?.value, 'Nie ustawiono');
    });

    it('reads the category and the city from the course, not from a form', () => {
        const profile = getLearnerJourneyProfile(
            courseFacts({ category: 'C', city: 'Poznań' }),
        );

        assert.equal(profile.statusItems[0]?.value, 'Prawo jazdy kat. C');
        assert.equal(profile.statusItems[3]?.value, 'Poznań');
        assert.equal(profile.sourceBadge, 'Na podstawie kursu');
    });

    it('sits on theory while theory is unfinished and no lesson has happened', () => {
        const profile = getLearnerJourneyProfile(
            courseFacts({ theory: { done: 12, required: 30 } }),
        );

        assert.equal(profile.activeStepId, 'theory');
        assert.equal(
            profile.statusItems[1]?.description,
            'teoria: 12 z 30 godzin',
        );
    });

    it('moves to practice once theory is complete or a lesson has happened', () => {
        assert.equal(
            getLearnerJourneyProfile(
                courseFacts({ theory: { done: 30, required: 30 } }),
            ).activeStepId,
            'practice',
        );
        assert.equal(
            getLearnerJourneyProfile(
                courseFacts({ practice: { done: 2, required: 30 } }),
            ).activeStepId,
            'practice',
        );
    });

    it('moves to the exam when both counters are closed', () => {
        const profile = getLearnerJourneyProfile(
            courseFacts({
                theory: { done: 30, required: 30 },
                practice: { done: 30, required: 30 },
            }),
        );

        assert.equal(profile.activeStepId, 'exam');
    });

    it('lets a scheduled or failed state exam outrank the counters', () => {
        for (const status of ['SCHEDULED', 'FAILED'] as const) {
            assert.equal(
                getLearnerJourneyProfile(
                    courseFacts({ exams: [stateExam('PRACTICAL', status)] }),
                ).activeStepId,
                'exam',
            );
        }
    });

    it('ends the road on a passed state practical exam', () => {
        const profile = getLearnerJourneyProfile(
            courseFacts({
                theory: { done: 1, required: 30 },
                exams: [stateExam('PRACTICAL', 'PASSED')],
            }),
        );

        assert.equal(profile.activeStepId, 'after-passing');
    });

    it('ignores an internal exam, which is only the school checking', () => {
        const profile = getLearnerJourneyProfile(
            courseFacts({
                exams: [
                    {
                        examKind: 'INTERNAL',
                        examType: 'PRACTICAL',
                        status: 'PASSED',
                    },
                ],
            }),
        );

        assert.equal(profile.activeStepId, 'theory');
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

describe('getLearnerJourneyChecklistSummary', () => {
    it('counts completed items', () => {
        const checklist = getLearnerJourneyChecklist('theory');
        const summary = getLearnerJourneyChecklistSummary(checklist);

        assert.equal(
            summary.completedCount,
            checklist.filter((i) => i.status === 'completed').length,
        );
        assert.equal(summary.totalCount, checklist.length);
    });

    it('returns the title of the first active item', () => {
        const checklist = getLearnerJourneyChecklist('goal');
        const summary = getLearnerJourneyChecklistSummary(checklist);
        const firstActive = checklist.find((i) => i.status === 'active');

        assert.equal(
            summary.activeItemTitle,
            firstActive?.title ?? 'Przejdź do kolejnego kroku ścieżki',
        );
    });

    it('falls back when there are no active items', () => {
        const summary = getLearnerJourneyChecklistSummary([]);

        assert.equal(
            summary.activeItemTitle,
            'Przejdź do kolejnego kroku ścieżki',
        );
        assert.equal(summary.completedCount, 0);
        assert.equal(summary.totalCount, 0);
    });
});

describe('getRecommendedActions', () => {
    const stepIds = [
        'goal',
        'formalities',
        'school',
        'theory',
        'practice',
        'exam',
        'after-passing',
    ];

    for (const stepId of stepIds) {
        it(`returns 3 recommended actions for step: ${stepId}`, () => {
            const actions = getRecommendedActions(stepId);

            assert.equal(actions.length, 3);
            for (const action of actions) {
                assert.ok(action.label, 'every action has a label');
                assert.ok(action.href, 'every action has an href');
                assert.ok(action.tag, 'every action has a tag');
            }
        });
    }

    it('returns default actions for an unknown stepId', () => {
        const defaultActions = getRecommendedActions('goal');
        const unknownActions = getRecommendedActions('nieznany-krok');

        assert.deepEqual(unknownActions, defaultActions);
    });
});
