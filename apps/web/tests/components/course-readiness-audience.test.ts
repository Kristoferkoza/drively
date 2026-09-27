import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// The card's second-person copy follows the audience (learner or staff), not the
// permission to edit, so a view-only instructor is not told the checklist is theirs.
const cardSource = readFileSync(
    'src/components/course-readiness/CourseReadinessCard.tsx',
    'utf8',
);
const staffCallSiteSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentCourseDetails.tsx',
    'utf8',
);
const learnerCallSiteSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/[uuid]/formalnosci/page.tsx',
    'utf8',
);

describe('CourseReadinessCard addresses the viewer, not the editor', () => {
    it('has a viewerIsLearner prop separate from editable, defaulting to the learner', () => {
        assert.match(cardSource, /viewerIsLearner\?:\s*boolean/);
        assert.match(cardSource, /viewerIsLearner\s*=\s*true/);
    });

    it('picks the "Ci" vs "kursantowi" copy from viewerIsLearner, never from editable', () => {
        const header = cardSource.slice(
            cardSource.indexOf('text-muted-foreground text-sm'),
            cardSource.indexOf('</p>'),
        );
        assert.match(header, /viewerIsLearner/);
        assert.doesNotMatch(header, /\beditable\b/);
        assert.match(header, /czego brakuje Ci/);
        assert.match(header, /czego kursantowi brakuje/);
    });

    it('the school-panel call site (always staff) tells the card its viewer is not the learner', () => {
        const readinessCall = staffCallSiteSource.slice(
            staffCallSiteSource.indexOf('<CourseReadinessCard'),
            staffCallSiteSource.indexOf(
                '/>',
                staffCallSiteSource.indexOf('<CourseReadinessCard'),
            ),
        );
        assert.match(readinessCall, /viewerIsLearner=\{false\}/);
    });

    it('the learner-facing /moje-kursy page relies on the learner default, not on editable', () => {
        assert.doesNotMatch(learnerCallSiteSource, /viewerIsLearner/);
        assert.doesNotMatch(learnerCallSiteSource, /\beditable\b/);
    });
});
