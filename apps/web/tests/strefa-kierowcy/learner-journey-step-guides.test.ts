import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { learnerJourneySteps } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learner-journey-data';
import {
    getLearnerJourneyStepGuide,
    getLearnerJourneyStepGuideByStepId,
    learnerJourneyStepGuides,
} from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/step-guides';

/**
 * L26-DZ-05: a guide that exists is a guide that answers all three questions.
 *
 * The row's criterion is "no dead step", and a dead step is not only a missing
 * page: a guide with an empty "what do I need" section is a page that opens and
 * says nothing. Both halves are asserted here, and the first one is the reason
 * the file exists: a step added to the journey without a guide fails this suite
 * rather than shipping as a card that leads nowhere.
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
