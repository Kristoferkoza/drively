import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    isCourseCompletionInView,
    rawCompletionCertificateStateSchema,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/completion-certificate';

// The backend answers both the state of the statutory conditions
// and whether THIS member may sign.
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
        theory_required: '26',
        first_aid_done: '4',
        first_aid_required: '4',
        theory_attendance_percent: 33,
        theory_source_label: '',
        theory_exempt_state_exam: false,
        practice_done: '30.00',
        practice_required: '30.00',
        internal_theory_exam_passed: true,
        internal_practical_exam_passed: true,
    },
    certificate: null,
    ...overrides,
});

describe('completion certificate state schema', () => {
    it('reads the condition state while no certificate exists yet', () => {
        const parsed =
            rawCompletionCertificateStateSchema.parse(buildRawState());

        assert.equal(parsed.canIssue, true);
        assert.equal(parsed.eligible, false);
        assert.equal(parsed.certificate, null);
        assert.equal(parsed.requirements.length, 3);
        assert.equal(parsed.requirements[0]?.met, false);
        assert.equal(parsed.snapshot.theoryAttendancePercent, 33);
        assert.equal(parsed.snapshot.theoryExemptStateExam, false);
        assert.equal(parsed.snapshot.firstAidDone, 4);
        assert.equal(parsed.snapshot.firstAidRequired, 4);
    });

    it('reads an art. 23a exemption alongside low theory attendance', () => {
        const parsed = rawCompletionCertificateStateSchema.parse(
            buildRawState({
                snapshot: {
                    theory_done: '0',
                    theory_required: '26',
                    first_aid_done: '0',
                    first_aid_required: '4',
                    theory_attendance_percent: 0,
                    theory_source_label:
                        'z licznika szkoły, brak list obecności',
                    theory_exempt_state_exam: true,
                    practice_done: '30.00',
                    practice_required: '30.00',
                    internal_theory_exam_passed: false,
                    internal_practical_exam_passed: true,
                },
            }),
        );

        assert.equal(parsed.snapshot.theoryExemptStateExam, true);
        assert.equal(parsed.snapshot.theoryAttendancePercent, 0);
        assert.equal(
            parsed.snapshot.theorySourceLabel,
            'z licznika szkoły, brak list obecności',
        );
    });

    it('reads an issued certificate with its number and date', () => {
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

    it('rejects a response that omits the issuing permission', () => {
        // Without `can_issue` the panel would have to guess the policy.
        const { can_issue: _omitted, ...withoutCanIssue } = buildRawState();

        assert.throws(() =>
            rawCompletionCertificateStateSchema.parse(withoutCanIssue),
        );
    });
});

describe('when the certificate and closure blocks are in view', () => {
    const stateWith = (practiceDone: boolean, issued = false) =>
        rawCompletionCertificateStateSchema.parse(
            buildRawState({
                requirements: [
                    {
                        key: 'theory_attendance',
                        label: 'Uczestnictwo w co najmniej 80% zajęć teoretycznych',
                        met: true,
                    },
                    {
                        key: 'practice_completed',
                        label: 'Odbyte w całości zajęcia praktyczne',
                        met: practiceDone,
                    },
                ],
                certificate: issued
                    ? {
                          uuid: '11111111-1111-1111-1111-111111111111',
                          number: '7/2026',
                          issued_at: '2026-07-25T10:00:00+02:00',
                          issued_by_name: 'Anna Kierownik',
                      }
                    : null,
            }),
        );

    it('waits behind a click while the learner is still in practice', () => {
        assert.equal(isCourseCompletionInView(stateWith(false), null), false);
    });

    it('opens once the backend reports the practice done', () => {
        assert.equal(isCourseCompletionInView(stateWith(true), null), true);
    });

    it('stays open for an issued certificate or a closed course', () => {
        assert.equal(
            isCourseCompletionInView(stateWith(false, true), null),
            true,
        );
        assert.equal(
            isCourseCompletionInView(stateWith(false), new Date('2026-07-25')),
            true,
        );
    });

    it('stays open when the conditions could not be read', () => {
        assert.equal(isCourseCompletionInView(null, null), true);
    });
});
