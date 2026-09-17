import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';

import { hasPassedStatePracticalExam } from './state-exam';
import { WAITING_WINDOWS, type WaitingWindow } from './waiting-copy';

// Half of what blocks a course belongs to somebody else. The product knows when
// each wait started, so it can say who has the case and when to start asking.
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
            (document.status === 'RECEIVED' || document.status === 'PENDING') &&
            document.verifiedAt === null;

        if (!isWaitingForSchool) continue;

        tracks.push(
            buildTrack(
                `document:${document.uuid}`,
                'SCHOOL',
                `Sprawdzenie dokumentu: ${document.typeLabel}`,
                // The office recorded the paperwork when it arrived, so the row's
                // own timestamp is when this wait started.
                document.updatedAt,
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

        // No number yet, but the school already accepted the PKK document: the
        // case sits in the office. Without it there is nothing to wait for.
        const pkkAccepted = (readiness?.documents ?? []).some(
            (document) =>
                document.type === 'PKK' && document.state === 'ACCEPTED',
        );
        if (!manual.pkkNumber && pkkAccepted) {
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

    // A date already granted is not a wait, it lives on the deadlines axis. It
    // also ends for good once the exam is passed: readiness stays true afterwards
    // and a passed exam is not SCHEDULED.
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
