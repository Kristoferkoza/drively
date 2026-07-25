import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawCompletionCertificateStateSchema } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/completionCertificateSchemas';

// L26-DOC-07: panel czyta stan przesłanek ustawowych i to, czy TEN pracownik
// może podpisać zaświadczenie — obie odpowiedzi pochodzą z backendu.
const buildRawState = (overrides: Record<string, unknown> = {}) => ({
    can_issue: true,
    eligible: false,
    requirements: [
        {
            key: 'theory_attendance',
            label: 'Uczestnictwo w co najmniej 80% zajęć teoretycznych',
            met: false,
        },
        {
            key: 'practice_completed',
            label: 'Odbyte w całości zajęcia praktyczne',
            met: true,
        },
        {
            key: 'internal_exam_passed',
            label: 'Zdany egzamin wewnętrzny (teoria i praktyka)',
            met: true,
        },
    ],
    snapshot: {
        theory_done: '10',
        theory_required: '30',
        theory_attendance_percent: 33,
        practice_done: '30.00',
        practice_required: '30.00',
        internal_theory_exam_passed: true,
        internal_practical_exam_passed: true,
    },
    certificate: null,
    ...overrides,
});

describe('completion certificate state schema', () => {
    it('czyta stan przesłanek, gdy zaświadczenia jeszcze nie wydano', () => {
        const parsed =
            rawCompletionCertificateStateSchema.parse(buildRawState());

        assert.equal(parsed.canIssue, true);
        assert.equal(parsed.eligible, false);
        assert.equal(parsed.certificate, null);
        assert.equal(parsed.requirements.length, 3);
        assert.equal(parsed.requirements[0].met, false);
        assert.equal(parsed.snapshot.theoryAttendancePercent, 33);
    });

    it('czyta wydane zaświadczenie razem z numerem i datą', () => {
        const parsed = rawCompletionCertificateStateSchema.parse(
            buildRawState({
                eligible: true,
                certificate: {
                    uuid: '11111111-1111-1111-1111-111111111111',
                    number: '7/2026',
                    issued_at: '2026-07-25T10:00:00+02:00',
                    issued_by_name: 'Anna Kierownik',
                },
            }),
        );

        assert.equal(parsed.certificate?.number, '7/2026');
        assert.equal(parsed.certificate?.issuedByName, 'Anna Kierownik');
        assert.ok(parsed.certificate?.issuedAt instanceof Date);
    });

    it('odrzuca odpowiedź bez informacji o uprawnieniu do wydania', () => {
        // Brak `can_issue` oznaczałby, że panel musiałby zgadywać politykę.
        const { can_issue: _omitted, ...withoutCanIssue } = buildRawState();

        assert.throws(() =>
            rawCompletionCertificateStateSchema.parse(withoutCanIssue),
        );
    });
});
