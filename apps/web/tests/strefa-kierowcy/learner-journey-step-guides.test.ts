import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { learnerJourneySteps } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learner-journey-data';
import {
    getLearnerJourneyStepGuide,
    getLearnerJourneyStepGuideByStepId,
    learnerJourneyStepGuides,
} from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/step-guides';

/**
 * No dead step: every step of the journey has a guide, and every guide answers all three
 * questions, so a new step without one fails here instead of leading nowhere.
 */

describe('learner journey step guides', () => {
    it('has a guide for every step of the journey', () => {
        const missing = learnerJourneySteps
            .filter((step) => !getLearnerJourneyStepGuideByStepId(step.id))
            .map((step) => `${step.order} ${step.title}`);

        assert.deepEqual(
            missing,
            [],
            `these steps have no instructions: ${missing.join(', ')}`,
        );
    });

    it('points every guide at a real step of the journey', () => {
        const stepIds = new Set(learnerJourneySteps.map((step) => step.id));

        for (const guide of learnerJourneyStepGuides) {
            assert.ok(
                stepIds.has(guide.stepId),
                `guide "${guide.slug}" names step "${guide.stepId}", which the journey does not have`,
            );
        }
    });

    it('answers all three questions in every guide', () => {
        for (const guide of learnerJourneyStepGuides) {
            for (const section of [guide.now, guide.needs, guide.next]) {
                assert.ok(
                    section.title.length > 0,
                    `guide "${guide.slug}" has an unnamed section`,
                );
                assert.ok(
                    section.items.length > 0,
                    `guide "${guide.slug}" has an empty "${section.title}" section`,
                );
            }
            assert.ok(
                guide.tips.length > 0,
                `guide "${guide.slug}" has no practical tips`,
            );
        }
    });

    it('keeps slugs unique, because the URL is the address of one step', () => {
        const slugs = learnerJourneyStepGuides.map((guide) => guide.slug);

        assert.equal(new Set(slugs).size, slugs.length);
    });

    it('finds a guide by its slug and by its step', () => {
        const [first] = learnerJourneyStepGuides;
        assert.ok(first);

        assert.equal(
            getLearnerJourneyStepGuide(first.slug)?.stepId,
            first.stepId,
        );
        assert.equal(
            getLearnerJourneyStepGuideByStepId(first.stepId)?.slug,
            first.slug,
        );
    });

    it('answers nothing for a slug nobody published', () => {
        assert.equal(
            getLearnerJourneyStepGuide('nie-ma-takiego-kroku'),
            undefined,
        );
    });
});
