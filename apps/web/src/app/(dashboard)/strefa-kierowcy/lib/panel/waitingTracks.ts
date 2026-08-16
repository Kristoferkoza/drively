import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';

import { hasPassedStatePracticalExam } from './stateExam';
import { WAITING_WINDOWS, type WaitingWindow } from './waitingCopy';

/**
 * The cases the learner does not hold.
 *
 * Half of what blocks a course belongs to somebody else: the school verifying a
 * document, the office issuing a PKK, the WORD handing out a date. The product
 * knows when each of those started, so it can say who has the case, how long it
 * normally takes and when the learner should start asking. Nobody else in the
 * Polish market says the second half of that sentence.
 */
export interface DriverZoneWaitingTrack {
    key: string;
    owner: 'SCHOOL' | 'OFFICE' | 'WORD';
    ownerLabel: string;
    /** What is being waited for, in the learner's words. */
    subject: string;
    since: Date | null;
    typical: string;
    nudge: string;
    /** True once the wait passed the window and asking is reasonable. */
    isOverdue: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const OWNER_LABELS: Record<DriverZoneWaitingTrack['owner'], string> = {
    SCHOOL: 'Szkoła',
    OFFICE: 'Wydział komunikacji',
    WORD: 'WORD',
};

const isPastWindow = (
    since: Date | null,
    window: WaitingWindow,
    now: Date,
): boolean => {
    if (!since) return false;

    return now.getTime() - since.getTime() > window.nudgeAfterDays * DAY_MS;
};

const buildTrack = (
    key: string,
    owner: DriverZoneWaitingTrack['owner'],
    subject: string,
    since: Date | null,
    window: WaitingWindow,
    now: Date,
): DriverZoneWaitingTrack => ({
    key,
    owner,
    // eslint-disable-next-line security/detect-object-injection -- owner is the closed union above, not user input
    ownerLabel: OWNER_LABELS[owner],
    subject,
    since,
    typical: window.typical,
    nudge: window.nudge,
    isOverdue: isPastWindow(since, window, now),
});

interface DriverZoneWaitingInput {
    readiness: CourseReadiness | null;
    course: MyCourse | null;
    now: Date;
}

export const getDriverZoneWaitingTracks = ({
    readiness,
    course,
    now,
}: DriverZoneWaitingInput): DriverZoneWaitingTrack[] => {
    const tracks: DriverZoneWaitingTrack[] = [];

    for (const document of readiness?.documents ?? []) {
        // Delivered and not yet judged: the learner has nothing left to do here.
        const isWaitingForSchool =
            document.latestAttachment !== null &&
            document.verifiedAt === null &&
            document.status !== 'ACCEPTED';

        if (!isWaitingForSchool) continue;

        tracks.push(
            buildTrack(
                `document:${document.uuid}`,
                'SCHOOL',
                `Sprawdzenie dokumentu: ${document.typeLabel}`,
                document.latestAttachment?.createdAt ?? null,
                WAITING_WINDOWS.documentVerification,
                now,
            ),
        );
    }

    const manual = readiness?.manual;
    if (manual) {
        // The profile is at the school when it was downloaded and not returned.
        if (manual.pkkDownloadedAt && !manual.pkkReturnedAt) {
            tracks.push(
                buildTrack(
                    'pkk:school',
                    'SCHOOL',
                    'Twój profil PKK jest u szkoły',
                    manual.pkkDownloadedAt,
                    WAITING_WINDOWS.pkkAtSchool,
                    now,
                ),
            );
        }

        // No number yet, but the learner already declared the application: the
        // case sits in the office. Without a declaration there is nothing to
        // wait for, so the track does not appear at all.
        if (!manual.pkkNumber && manual.pkkCompleted) {
            tracks.push(
                buildTrack(
                    'pkk:office',
                    'OFFICE',
                    'Wydanie numeru PKK',
                    null,
                    WAITING_WINDOWS.pkkAtOffice,
                    now,
                ),
            );
        }
    }

    // A date already granted is not a wait: it lives in the deadlines axis.
    // The wait is the gap between being ready and having a date at all. It also
    // ends for good once the exam is passed: readiness stays true afterwards,
    // and a passed exam is not SCHEDULED, so without this the graduate was told
    // they are still waiting for a date they already used.
    const hasStateExamDate = (course?.exams ?? []).some(
        (exam) =>
            exam.examKind === 'STATE' &&
            exam.status === 'SCHEDULED' &&
            exam.scheduledAt !== null,
    );
    const isReadyForStateExam = Boolean(readiness?.practicalExamReady);

    if (
        isReadyForStateExam &&
        !hasStateExamDate &&
        !hasPassedStatePracticalExam(course)
    ) {
        tracks.push(
            buildTrack(
                'exam:word-date',
                'WORD',
                'Termin egzaminu państwowego',
                null,
                WAITING_WINDOWS.wordExamDate,
                now,
            ),
        );
    }

    return tracks;
};
