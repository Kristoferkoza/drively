import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatExportFormat,
    getOfficialEntrySignatureHint,
    getPracticeUnitsFieldDescription,
    isServerFetchUserAgent,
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
        canSign = true,
    ) =>
        getOfficialEntrySignatureHint({
            instructorSigned,
            studentSigned,
            locked,
            canSign,
        });

    it('asks the instructor to sign first while nobody has', () => {
        assert.match(
            hint(false, false),
            /^Najpierw podpisz wpis jako instruktor\./,
        );
    });

    it('tells the office the card waits for the instructor instead of asking it to sign', () => {
        assert.match(
            hint(false, false, false, false),
            /czeka na podpis instruktora prowadzącego/,
        );
        assert.doesNotMatch(
            hint(false, false, false, false),
            /Najpierw podpisz/,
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

describe('the documentation history in words', () => {
    it('names the print export "Wydruk" instead of its stored value', () => {
        assert.equal(formatExportFormat('print_payload'), 'Wydruk');
        assert.equal(formatExportFormat('pdf'), 'pdf');
    });

    it("treats the web server's own fetch as no device and keeps a browser", () => {
        assert.equal(isServerFetchUserAgent('node'), true);
        assert.equal(isServerFetchUserAgent('undici'), true);
        assert.equal(
            isServerFetchUserAgent(
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/141.0',
            ),
            false,
        );
    });
});
