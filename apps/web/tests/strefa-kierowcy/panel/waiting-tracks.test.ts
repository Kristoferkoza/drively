import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getDriverZoneWaitingTracks } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/waiting-tracks';
import type {
    CourseDocument,
    CourseReadiness,
} from '@/lib/course-readiness/schemas';

const NOW = new Date('2026-08-14T10:00:00Z');

const attachment = (createdAt: Date) =>
    ({
        uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        createdAt,
    }) as unknown as NonNullable<CourseDocument['latestAttachment']>;

const document = (overrides: Partial<CourseDocument> = {}): CourseDocument =>
    ({
        uuid: '11111111-1111-4111-8111-111111111111',
        typeLabel: 'Orzeczenie lekarskie',
        status: 'RECEIVED',
        required: true,
        verifiedAt: null,
        latestAttachment: null,
        ...overrides,
    }) as CourseDocument;

const readiness = (overrides: Partial<CourseReadiness> = {}): CourseReadiness =>
    ({
        documents: [],
        manual: { pkkNumber: '', pkkCompleted: false },
        ...overrides,
    }) as unknown as CourseReadiness;

const manual = (
    fields: Partial<CourseReadiness['manual']>,
): CourseReadiness['manual'] =>
    ({
        pkkNumber: '',
        pkkCompleted: false,
        pkkDownloadedAt: null,
        pkkReturnedAt: null,
        ...fields,
    }) as CourseReadiness['manual'];

describe('getDriverZoneWaitingTracks', () => {
    it('has nothing to show without data', () => {
        assert.deepEqual(
            getDriverZoneWaitingTracks({
                readiness: null,
                course: null,
                now: NOW,
            }),
            [],
        );
    });

    it('waits on the school for a delivered document nobody judged yet', () => {
        const [track] = getDriverZoneWaitingTracks({
            readiness: readiness({
                documents: [
                    document({
                        latestAttachment: attachment(
                            new Date('2026-08-13T10:00:00Z'),
                        ),
                    }),
                ],
            }),
            course: null,
            now: NOW,
        });

        assert.equal(track?.owner, 'SCHOOL');
        assert.equal(track?.ownerLabel, 'Szkoła');
        assert.equal(track?.isOverdue, false);
    });

    it('says asking is reasonable once the verification window passed', () => {
        const [track] = getDriverZoneWaitingTracks({
            readiness: readiness({
                documents: [
                    document({
                        latestAttachment: attachment(
                            new Date('2026-08-01T10:00:00Z'),
                        ),
                    }),
                ],
            }),
            course: null,
            now: NOW,
        });

        assert.equal(track?.isOverdue, true);
        assert.match(track?.nudge ?? '', /szkoły/i);
    });

    it('leaves an accepted document alone, because nobody is waiting', () => {
        const tracks = getDriverZoneWaitingTracks({
            readiness: readiness({
                documents: [
                    document({
                        status: 'ACCEPTED',
                        verifiedAt: new Date('2026-08-12T10:00:00Z'),
                        latestAttachment: attachment(
                            new Date('2026-08-10T10:00:00Z'),
                        ),
                    }),
                ],
            }),
            course: null,
            now: NOW,
        });

        assert.deepEqual(tracks, []);
    });

    it('shows the profile sitting at the school after it was downloaded', () => {
        const [track] = getDriverZoneWaitingTracks({
            readiness: readiness({
                manual: manual({
                    pkkDownloadedAt: new Date('2026-08-12T10:00:00Z'),
                }),
            }),
            course: null,
            now: NOW,
        });

        assert.equal(track?.key, 'pkk:school');
        assert.equal(track?.owner, 'SCHOOL');
    });

    it('drops the profile track once the school returned it', () => {
        const tracks = getDriverZoneWaitingTracks({
            readiness: readiness({
                manual: manual({
                    pkkDownloadedAt: new Date('2026-08-01T10:00:00Z'),
                    pkkReturnedAt: new Date('2026-08-10T10:00:00Z'),
                }),
            }),
            course: null,
            now: NOW,
        });

        assert.deepEqual(tracks, []);
    });

    it('waits on the office only when the learner said they applied', () => {
        const withoutDeclaration = getDriverZoneWaitingTracks({
            readiness: readiness({ manual: manual({ pkkCompleted: false }) }),
            course: null,
            now: NOW,
        });
        assert.deepEqual(withoutDeclaration, []);

        const [track] = getDriverZoneWaitingTracks({
            readiness: readiness({ manual: manual({ pkkCompleted: true }) }),
            course: null,
            now: NOW,
        });
        assert.equal(track?.owner, 'OFFICE');
    });

    it('waits on the WORD once the learner is ready and has no date', () => {
        const [track] = getDriverZoneWaitingTracks({
            readiness: readiness({ practicalExamReady: true }),
            course: { exams: [] } as unknown as MyCourse,
            now: NOW,
        });

        assert.equal(track?.owner, 'WORD');
        assert.match(track?.typical ?? '', /5 tygodni/);
    });

    it('stops waiting on the WORD once a date exists, because that is a deadline', () => {
        const tracks = getDriverZoneWaitingTracks({
            readiness: readiness({ practicalExamReady: true }),
            course: {
                exams: [
                    {
                        uuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        status: 'SCHEDULED',
                        scheduledAt: new Date('2026-09-20T08:00:00Z'),
                    },
                ],
            } as unknown as MyCourse,
            now: NOW,
        });

        assert.deepEqual(tracks, []);
    });

    it('stops waiting on the WORD once the exam is passed, not only scheduled', () => {
        // Readiness stays true after the exam and a passed exam is not
        // SCHEDULED, so the graduate used to be told they wait for a date.
        const tracks = getDriverZoneWaitingTracks({
            readiness: readiness({ practicalExamReady: true }),
            course: {
                exams: [
                    {
                        uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        status: 'PASSED',
                        scheduledAt: new Date('2026-07-14T08:00:00Z'),
                    },
                ],
            } as unknown as MyCourse,
            now: NOW,
        });

        assert.deepEqual(tracks, []);
    });

    it('says nothing about the WORD before the school marks the learner ready', () => {
        const tracks = getDriverZoneWaitingTracks({
            readiness: readiness({ practicalExamReady: false }),
            course: { exams: [] } as unknown as MyCourse,
            now: NOW,
        });

        assert.deepEqual(tracks, []);
    });
});
