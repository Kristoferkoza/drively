import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getDriverZoneRoadmap } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/roadmap';
import type {
    CourseDocument,
    CourseReadiness,
} from '@/lib/course-readiness/schemas';

const document = (overrides: Partial<CourseDocument> = {}): CourseDocument =>
    ({
        uuid: '11111111-1111-4111-8111-111111111111',
        typeLabel: 'Orzeczenie lekarskie',
        status: 'MISSING',
        required: true,
        verifiedAt: null,
        latestAttachment: null,
        ...overrides,
    }) as CourseDocument;

const readiness = (overrides: Partial<CourseReadiness> = {}): CourseReadiness =>
    ({
        documents: [],
        manual: { theoryCompleted: false, theoryPassedInWord: false },
        ...overrides,
    }) as unknown as CourseReadiness;

const course = (overrides: Partial<MyCourse> = {}): MyCourse =>
    ({
        uuid: '22222222-2222-4222-8222-222222222222',
        progress: {
            theory: { done: 0, required: 30 },
            practice: { done: 0, required: 30 },
        },
        exams: [],
        ...overrides,
    }) as unknown as MyCourse;

const rowFor = (
    rows: ReturnType<typeof getDriverZoneRoadmap>,
    stepId: string,
) => rows.find((row) => row.stepId === stepId);

describe('getDriverZoneRoadmap', () => {
    it('always draws the whole road, even without a course', () => {
        const rows = getDriverZoneRoadmap({ readiness: null, course: null });

        assert.equal(rows.length, 7);
        assert.ok(rows.every((row) => row.statusLabel.length > 0));
    });

    it('never ticks formalities off a step index, only off documents', () => {
        // A learner deep into practice whose documents are still missing.
        const rows = getDriverZoneRoadmap({
            readiness: readiness({ documents: [document()] }),
            course: course({
                progress: {
                    theory: { done: 30, required: 30 },
                    practice: { done: 20, required: 30 },
                } as MyCourse['progress'],
            }),
        });

        assert.equal(rowFor(rows, 'formalities')?.status, 'IN_PROGRESS');
        assert.equal(rowFor(rows, 'practice')?.status, 'IN_PROGRESS');
    });

    it('marks formalities done when every required document is accepted', () => {
        const rows = getDriverZoneRoadmap({
            readiness: readiness({
                documents: [document({ status: 'ACCEPTED' })],
            }),
            course: course(),
        });

        assert.equal(rowFor(rows, 'formalities')?.status, 'DONE');
    });

    it('says the school has the case while a document waits for a verdict', () => {
        const rows = getDriverZoneRoadmap({
            readiness: readiness({
                documents: [
                    document({
                        status: 'RECEIVED',
                        latestAttachment:
                            {} as CourseDocument['latestAttachment'],
                    }),
                ],
            }),
            course: course(),
        });

        assert.equal(rowFor(rows, 'formalities')?.status, 'WAITING_SCHOOL');
        assert.equal(
            rowFor(rows, 'formalities')?.statusLabel,
            'Czekasz na szkołę',
        );
    });

    it('accepts theory passed in the WORD even with an open counter', () => {
        const rows = getDriverZoneRoadmap({
            readiness: readiness({
                manual: {
                    theoryCompleted: false,
                    theoryPassedInWord: true,
                } as CourseReadiness['manual'],
            }),
            course: course(),
        });

        assert.equal(rowFor(rows, 'theory')?.status, 'DONE');
    });

    it('explains a blocked step instead of leaving it silent', () => {
        const rows = getDriverZoneRoadmap({ readiness: null, course: null });
        const exam = rowFor(rows, 'exam');

        assert.equal(exam?.status, 'BLOCKED');
        assert.ok(exam?.blockedReason.length > 0);
    });

    it('never tells an enrolled learner to enroll', () => {
        const rows = getDriverZoneRoadmap({
            readiness: readiness({ documents: [document()] }),
            course: course(),
        });
        const practice = rowFor(rows, 'practice');

        assert.equal(practice?.status, 'BLOCKED');
        assert.doesNotMatch(
            practice?.blockedReason ?? '',
            /po zapisie na kurs/,
        );
        assert.match(practice?.blockedReason ?? '', /dokument/i);
    });

    it('sends a candidate without a course to their own paperwork', () => {
        // The medical exam and the PKK application happen at the office, before
        // any school exists, and this step carries the learner's declarations.
        const rows = getDriverZoneRoadmap({ readiness: null, course: null });
        const formalities = rowFor(rows, 'formalities');

        assert.equal(formalities?.status, 'IN_PROGRESS');
        assert.equal(formalities?.blockedReason, '');
        assert.equal(
            rowFor(rows, 'practice')?.blockedReason,
            'Jazdy zaczynają się po zapisie na kurs.',
        );
    });

    it('closes the road on a passed state practical exam', () => {
        const rows = getDriverZoneRoadmap({
            readiness: null,
            course: course({
                exams: [
                    {
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        status: 'PASSED',
                    },
                ] as unknown as MyCourse['exams'],
            }),
        });

        assert.equal(rowFor(rows, 'exam')?.status, 'DONE');
        assert.equal(rowFor(rows, 'after-passing')?.status, 'DONE');
    });

    it('keeps the exam step open while a date exists but no verdict', () => {
        const rows = getDriverZoneRoadmap({
            readiness: null,
            course: course({
                exams: [
                    {
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        status: 'SCHEDULED',
                    },
                ] as unknown as MyCourse['exams'],
            }),
        });

        assert.equal(rowFor(rows, 'exam')?.status, 'IN_PROGRESS');
        assert.equal(rowFor(rows, 'after-passing')?.status, 'BLOCKED');
    });
});
