import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getOfficialEntrySignatureHint,
    getPracticeUnitsFieldDescription,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/lesson-documentation-formatters';

// The hint names the 60-minute unit the backend computes (duration / 3600 s) and the
// panel renders, so an example typed from it does not overstate hours.
describe('getPracticeUnitsFieldDescription', () => {
    it('names the same 60-minute unit the rest of the product computes and renders', () => {
        assert.equal(
            getPracticeUnitsFieldDescription(),
            'Np. 1,5 dla 90 minut przy jednostce 60-minutowej.',
        );
    });
});

describe('getOfficialEntrySignatureHint', () => {
    const hint = (
        instructorSigned: boolean,
        studentSigned: boolean,
        locked = false,
    ) =>
        getOfficialEntrySignatureHint({
            instructorSigned,
            studentSigned,
            locked,
        });

    it('asks the instructor to sign first while nobody has', () => {
        assert.match(
            hint(false, false),
            /^Najpierw podpisz wpis jako instruktor\./,
        );
    });

    it('says the card waits for the learner once the instructor signed', () => {
        assert.match(hint(true, false), /czeka na podpis kursanta/);
        assert.doesNotMatch(hint(true, false), /Najpierw podpisz/);
    });

    it('offers the lock once both signed, and says a locked entry needs a correction', () => {
        assert.match(hint(true, true), /Zablokuj wpis/);
        assert.match(hint(true, true, true), /wymaga zgłoszenia korekty/);
    });
});
