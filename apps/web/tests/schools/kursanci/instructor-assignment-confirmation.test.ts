import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getInstructorAssignmentConfirmation } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/instructor-assignment-confirmation';

const CURRENT = 'instructor-current';
const PREFERRED = 'instructor-preferred';
const OTHER = 'instructor-other';

const confirm = (
    currentUuid: string | null,
    selectedUuid: string | null,
    preferredUuid: string | null = null,
) =>
    getInstructorAssignmentConfirmation({
        currentUuid,
        selectedUuid,
        preferredUuid,
        preferredName: 'Adam Instruktor',
    });

describe('instructor assignment confirmation', () => {
    it('does not promise a new instructor when the choice is unchanged', () => {
        const confirmation = confirm(CURRENT, CURRENT);

        assert.doesNotMatch(confirmation.description, /nowego instruktora/);
        assert.match(confirmation.description, /nie dostanie powiadomienia/);
        assert.equal(confirmation.overridesPreference, false);
    });

    it('asks for no reason when an assignment against the pick stays as it is', () => {
        const confirmation = confirm(CURRENT, CURRENT, PREFERRED);

        assert.equal(confirmation.overridesPreference, false);
        assert.doesNotMatch(confirmation.title, /wbrew/);
    });

    it('announces the new instructor when the choice changes', () => {
        const confirmation = confirm(CURRENT, OTHER);

        assert.match(confirmation.description, /nowego instruktora/);
        assert.equal(confirmation.confirmLabel, 'Zapisz instruktora');
    });

    it('treats clearing the assignment as a removal, not a new instructor', () => {
        const confirmation = confirm(CURRENT, null);

        assert.equal(confirmation.title, 'Usunąć przypisanie instruktora?');
        assert.doesNotMatch(confirmation.description, /nowego instruktora/);
    });

    it('asks for a reason when somebody other than the pick is seated', () => {
        const confirmation = confirm(null, OTHER, PREFERRED);

        assert.equal(confirmation.overridesPreference, true);
        assert.match(confirmation.description, /Adam Instruktor/);
        assert.equal(confirmation.confirmLabel, 'Przypisz mimo to');
    });
});
