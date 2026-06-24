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
    it('zwraca completed dla kroku przed aktywnym', () => {
        assert.equal(
            getLearnerJourneyStepStatus('goal', 'theory'),
            'completed',
        );
        assert.equal(
            getLearnerJourneyStepStatus('formalities', 'practice'),
            'completed',
        );
    });

    it('zwraca active dla aktywnego kroku', () => {
        assert.equal(getLearnerJourneyStepStatus('theory', 'theory'), 'active');
        assert.equal(getLearnerJourneyStepStatus('goal', 'goal'), 'active');
    });

    it('zwraca upcoming dla kroku po aktywnym', () => {
        assert.equal(getLearnerJourneyStepStatus('exam', 'theory'), 'upcoming');
        assert.equal(
            getLearnerJourneyStepStatus('after-passing', 'goal'),
            'upcoming',
        );
    });

    it('zwraca upcoming dla nieznanych stepId', () => {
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
    it('liczy ukończone elementy', () => {
        const checklist = getLearnerJourneyChecklist(fullPreferences, 'theory');
        const summary = getLearnerJourneyChecklistSummary(checklist);

        assert.equal(
            summary.completedCount,
            checklist.filter((i) => i.status === 'completed').length,
        );
        assert.equal(summary.totalCount, checklist.length);
    });

    it('zwraca tytuł pierwszego aktywnego elementu', () => {
        const checklist = getLearnerJourneyChecklist(emptyPreferences, 'goal');
        const summary = getLearnerJourneyChecklistSummary(checklist);
        const firstActive = checklist.find((i) => i.status === 'active');

        assert.equal(
            summary.activeItemTitle,
            firstActive?.title ?? 'Przejdź do kolejnego kroku ścieżki',
        );
    });

    it('zwraca fallback gdy brak aktywnych elementów', () => {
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
        it(`zwraca 3 rekomendowane akcje dla kroku: ${stepId}`, () => {
            const actions = getRecommendedActions(stepId);

            assert.equal(actions.length, 3);
            for (const action of actions) {
                assert.ok(action.label, 'każda akcja ma label');
                assert.ok(action.href, 'każda akcja ma href');
                assert.ok(action.tag, 'każda akcja ma tag');
            }
        });
    }

    it('zwraca domyślne akcje dla nieznanego stepId', () => {
        const defaultActions = getRecommendedActions('goal');
        const unknownActions = getRecommendedActions('nieznany-krok');

        assert.deepEqual(unknownActions, defaultActions);
    });
});
