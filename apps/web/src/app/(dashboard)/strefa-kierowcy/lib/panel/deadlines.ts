import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

import type { DriverZoneReminder } from '../schemas';

/**
 * Every date the learner has to keep, on one axis.
 *
 * The state exam carries a second line nobody else states: the last day the
 * date can be cancelled without paying again. Missing that deadline is the most
 * common way a candidate loses money, and the rule (two working days before)
 * lives here rather than in copy, so it stays true over a weekend.
 */
export interface DriverZoneDeadline {
    key: string;
    label: string;
    at: Date;
    kind: 'LESSON' | 'INTERNAL_EXAM' | 'STATE_EXAM' | 'REMINDER';
    /** Only for the state exam: last day of a free cancellation. */
    freeCancelUntil: Date | null;
}

const FREE_CANCEL_WORKING_DAYS = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

const isWeekend = (date: Date): boolean => {
    const day = date.getDay();

    return day === 0 || day === 6;
};

/** Walks back over weekends, because an office does not count Saturday. */
const subtractWorkingDays = (from: Date, days: number): Date => {
    const result = new Date(from);
    let left = days;

    while (left > 0) {
        result.setDate(result.getDate() - 1);
        if (!isWeekend(result)) left -= 1;
    }

    return result;
};

const EXAM_LABELS: Record<'THEORY' | 'PRACTICAL', string> = {
    THEORY: 'teoria',
    PRACTICAL: 'praktyka',
};

interface DriverZoneDeadlinesInput {
    course: MyCourse | null;
    reminders: DriverZoneReminder[];
    now: Date;
}

export const getDriverZoneDeadlines = ({
    course,
    reminders,
    now,
}: DriverZoneDeadlinesInput): DriverZoneDeadline[] => {
    const deadlines: DriverZoneDeadline[] = [];

    if (course?.nextLessonAt) {
        deadlines.push({
            key: 'lesson:next',
            label: 'Najbliższa jazda',
            at: course.nextLessonAt,
            kind: 'LESSON',
            freeCancelUntil: null,
        });
    }

    for (const exam of course?.exams ?? []) {
        if (!exam.scheduledAt) continue;
        if (exam.status !== 'SCHEDULED') continue;

        const isState = exam.examKind === 'STATE';
        const examTypeLabel =
            exam.examType === 'THEORY'
                ? EXAM_LABELS.THEORY
                : EXAM_LABELS.PRACTICAL;

        deadlines.push({
            key: `exam:${exam.uuid}`,
            label: isState
                ? `Egzamin państwowy: ${examTypeLabel}`
                : `Egzamin wewnętrzny: ${examTypeLabel}`,
            at: exam.scheduledAt,
            kind: isState ? 'STATE_EXAM' : 'INTERNAL_EXAM',
            freeCancelUntil: isState
                ? subtractWorkingDays(
                      exam.scheduledAt,
                      FREE_CANCEL_WORKING_DAYS,
                  )
                : null,
        });
    }

    for (const reminder of reminders) {
        if (!reminder.isActive) continue;
        if (reminder.completedAt) continue;

        deadlines.push({
            key: `reminder:${reminder.uuid}`,
            label: reminder.title,
            at: reminder.dueDate,
            kind: 'REMINDER',
            freeCancelUntil: null,
        });
    }

    return deadlines
        .filter((deadline) => deadline.at.getTime() >= now.getTime())
        .sort((first, second) => first.at.getTime() - second.at.getTime());
};

/**
 * The 30 days a fresh driver may drive on the temporary licence in mObywatel,
 * counted from the passed state practical exam.
 *
 * The probation calculator needs the issue date of the document, which the
 * product does not know, so this is the only date after the exam it can state
 * on its own.
 */
export interface TemporaryLicenceWindow {
    passedAt: Date;
    expiresAt: Date;
    daysLeft: number;
}

const TEMPORARY_LICENCE_DAYS = 30;

export const getTemporaryLicenceWindow = (
    course: MyCourse | null,
    now: Date,
): TemporaryLicenceWindow | null => {
    const passed = (course?.exams ?? []).find(
        (exam) =>
            exam.examKind === 'STATE' &&
            exam.examType === 'PRACTICAL' &&
            exam.status === 'PASSED' &&
            exam.scheduledAt !== null,
    );

    if (!passed?.scheduledAt) return null;

    const expiresAt = new Date(passed.scheduledAt);
    expiresAt.setDate(expiresAt.getDate() + TEMPORARY_LICENCE_DAYS);

    return {
        passedAt: passed.scheduledAt,
        expiresAt,
        daysLeft: Math.max(
            0,
            Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS),
        ),
    };
};
