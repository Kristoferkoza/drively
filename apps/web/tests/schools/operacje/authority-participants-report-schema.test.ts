import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawAuthorityParticipantsReportSchema } from '@/app/(dashboard)/szkoly/[slug]/operacje/zgloszenia/authority-report-schemas';

const payload = (intakeFrom: string | null, intakeTo = intakeFrom) => ({
    school_name: 'OSK Test',
    generated_at: '2026-10-07T08:00:00Z',
    report_version: 'Wzór: zgłoszenie do starosty',
    legal_basis: 'art. 27 ust. 1 pkt 1 ustawy o kierujących pojazdami',
    intake_from: intakeFrom,
    intake_to: intakeTo,
    participant_count: 1,
    first_session: null,
    participants: [
        {
            enrollment_uuid: '00000000-0000-4000-8000-000000000001',
            full_name: 'Anna Kowalczyk',
            category: 'B',
            started_at: '2026-09-01',
        },
    ],
});

// The report names its intake and how many people it lists; without the date the
// page warns that the list cannot be filed, so both shapes must parse.
describe('authority participants report schema', () => {
    it('reads the intake days and the participant count', () => {
        const report = rawAuthorityParticipantsReportSchema.parse(
            payload('2026-09-01', '2026-09-30'),
        );
        assert.ok(report.intakeFrom instanceof Date);
        assert.equal(
            report.intakeFrom.toISOString().slice(0, 10),
            '2026-09-01',
        );
        assert.equal(report.intakeTo?.toISOString().slice(0, 10), '2026-09-30');
        assert.equal(report.participantCount, 1);
    });

    it('accepts a report without an intake', () => {
        const report = rawAuthorityParticipantsReportSchema.parse(
            payload(null),
        );
        assert.equal(report.intakeFrom, null);
        assert.equal(report.intakeTo, null);
    });
});
