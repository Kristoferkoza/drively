import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getLearnerJourneyChecklist,
    getLearnerJourneyChecklistSummary,
    getLearnerJourneyStepStatus,
} from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyProfile';
import { getRecommendedActions } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyRecommendations';
import type { DriverZoneUserPreferences } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';

const emptyPreferences: DriverZoneUserPreferences = {
    uuid: '00000000-0000-0000-0000-000000000000',
    city: '',
    courseStage: '',
    licenseCategories: [],
    topics: [],
    learningCategories: [],
    jobOfferTypes: [],
    interestedInJobOffers: true,
    notifyAboutRecommendations: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
};

const fullPreferences: DriverZoneUserPreferences = {
    uuid: '00000000-0000-0000-0000-000000000001',
    city: 'Warszawa',
    courseStage: 'THEORY_IN_PROGRESS',
    licenseCategories: ['B'],
    topics: [],
    learningCategories: [],
    jobOfferTypes: [],
    interestedInJobOffers: true,
    notifyAboutRecommendations: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
};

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
        const checklist = getLearnerJourneyChecklist(fullPreferences, 'theory');
        const summary = getLearnerJourneyChecklistSummary(checklist);

        assert.equal(
            summary.completedCount,
            checklist.filter((i) => i.status === 'completed').length,
        );
        assert.equal(summary.totalCount, checklist.length);
    });

    it('returns the title of the first active item', () => {
        const checklist = getLearnerJourneyChecklist(emptyPreferences, 'goal');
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
