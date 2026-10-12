import type { BadgeVariant } from '@/components/ui/badge';

import type { CourseExam } from '@/lib/course-exams/schemas';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { calculatePercent, clampPercent } from '@/lib/formatters/number';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import { myCourseRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';
import {
    getLessonStatusLabel,
    getLessonStatusVariant,
} from '@/lib/status/lessons';

import type { MyCourse, PracticeProgress, ProgressPart } from './schemas';

// Only the WORD theory result is the learner's to enter, once the exam has
// taken place; the practical one counts towards the school's pass rate.
export const canRecordTheoryResult = (
    exam: Pick<CourseExam, 'examKind' | 'examType' | 'status' | 'scheduledAt'>,
    now: Date,
): boolean =>
    exam.examKind === 'STATE' &&
    exam.examType === 'THEORY' &&
    exam.status !== 'CANCELLED' &&
    (exam.scheduledAt === null || exam.scheduledAt.getTime() <= now.getTime());

// A closed course is INACTIVE with the reason the school recorded; an inactive
// course without one was never closed.
export const isClosedCourse = (
    course: Pick<MyCourse, 'status' | 'closureReason'>,
): boolean => course.status === 'INACTIVE' && Boolean(course.closureReason);

type CourseReviewView =
    | { kind: 'preview'; review: NonNullable<MyCourse['review']> }
    | { kind: 'ask' }
    | null;

// The one decision every screen reads: a sent review stays visible, and every
// closed course is asked, whatever the exam result or the closure reason
// (asking only the satisfied would skew the reviews). A running course is not.
export const getCourseReviewView = (
    course: Pick<MyCourse, 'status' | 'closureReason' | 'review'>,
): CourseReviewView => {
    if (course.review) return { kind: 'preview', review: course.review };
    return isClosedCourse(course) ? { kind: 'ask' } : null;
};

export interface SchoolQuestion {
    key: string;
    label: string;
    message: string;
}

// A graduate is offered what else the school does, asked in the course chat:
// no prices and no ordering. An interrupted course is not asked.
export const getSchoolQuestions = (
    course: Pick<
        MyCourse,
        'status' | 'closureReason' | 'category' | 'schoolOfferCategories'
    >,
): SchoolQuestion[] => {
    if (!isClosedCourse(course) || course.closureReason !== 'COMPLETED') {
        return [];
    }

    return [
        {
            key: 'extra-lessons',
            label: 'Jazdy doszkalające',
            message: 'Dzień dobry, chcę zapytać o jazdy doszkalające.',
        },
        ...course.schoolOfferCategories
            .filter((category) => category.code !== course.category)
            .map((category) => ({
                key: `category:${category.code}`,
                label:
                    category.name && category.name !== category.code
                        ? `Kategoria ${category.code}: ${category.name}`
                        : `Kategoria ${category.code}`,
                message: `Dzień dobry, chcę zapytać o kurs na kategorię ${category.code}.`,
            })),
    ];
};

export const buildAskSchoolHref = (
    courseUuid: string,
    message: string,
): string =>
    `${myCourseRoutes.detailsMessages.format({ courseUuid })}?wiadomosc=${encodeURIComponent(message)}`;

export type SchoolContactKind = 'thread' | 'email' | 'phone';

/** The course thread whenever the learner can write in it; e-mail, then the phone, only for a read-only one. */
export const getSchoolContact = (
    course: Pick<MyCourse, 'uuid' | 'chatCanSend' | 'school'>,
): { kind: SchoolContactKind; href: string } | null => {
    if (course.chatCanSend) {
        return {
            kind: 'thread',
            href: myCourseRoutes.detailsMessages.format({
                courseUuid: course.uuid,
            }),
        };
    }
    if (course.school.email) {
        return { kind: 'email', href: `mailto:${course.school.email}` };
    }
    if (course.school.phone) {
        return {
            kind: 'phone',
            href: `tel:${course.school.phone.replace(/\s/g, '')}`,
        };
    }
    return null;
};

// What a graduate hands to a friend: the school and how to reach it, never
// anything about the learner, and no tracking code.
export const buildSchoolRecommendation = (
    course: Pick<MyCourse, 'school'>,
): string => {
    const sentences = [
        `Polecam szkołę jazdy ${course.school.name} (${course.school.city}).`,
    ];
    if (course.school.phone) sentences.push(`Telefon: ${course.school.phone}.`);
    if (course.school.website)
        sentences.push(`Strona: ${course.school.website}.`);

    return sentences.join(' ');
};

export const describeIssuedCertificate = (course: MyCourse): string | null =>
    course.completionCertificateIssuedAt
        ? `Zaświadczenie o ukończeniu szkolenia wydane ${formatDate(course.completionCertificateIssuedAt)}. Dokument otrzymujesz w szkole.`
        : null;

// The "you have an active course" banner used to fire off `courses.length > 0`,
// so a school that closed the only course kept hearing they had an active one
// with no ride booked yet, which is false the moment the enrolment closes.
export const hasActiveCourse = (courses: MyCourse[]): boolean =>
    courses.some((course) => isActiveCourseStatus(course.status));

/** Only the day is read off the lesson, so anything carrying a date fits. */
export const toLessonDateTime = (
    lesson: Pick<DrivingLesson, 'date'>,
    time: string,
): Date => {
    const [hours = '0', minutes = '0', seconds = '0'] = time.split(':');
    const date = new Date(lesson.date);
    date.setHours(Number(hours), Number(minutes), Number(seconds), 0);
    return date;
};

const getCourseNextLessonDate = (course: MyCourse): Date | null => {
    if (!course.nextLesson) return null;
    return toLessonDateTime(course.nextLesson, course.nextLesson.startTime);
};

const findNearestLessonCourse = (courses: MyCourse[]): MyCourse | null => {
    return courses.reduce<MyCourse | null>((nearest, course) => {
        const currentDate = getCourseNextLessonDate(course);
        if (!currentDate) return nearest;

        const nearestDate = nearest ? getCourseNextLessonDate(nearest) : null;
        if (!nearestDate || currentDate.getTime() < nearestDate.getTime()) {
            return course;
        }

        return nearest;
    }, null);
};

export const formatCourseTitle = (
    course: Pick<MyCourse, 'category' | 'courseLabel'>,
): string =>
    course.courseLabel
        ? `Kat. ${course.category} - ${course.courseLabel}`
        : `Kat. ${course.category}`;

// The learner's words for the backend's `awaiting_school_confirmation`: the lesson ended and nobody has recorded it yet.
const AWAITING_LESSON_ENTRY_LABEL = 'Czeka na wpis';

/** The banner and the course card mark the next lesson alike: an unrecorded past lesson first, then its status. */
export const getNextLessonBadge = (
    status: DrivingLesson['status'],
    awaitingEntry: boolean,
): { label: string; variant: BadgeVariant } =>
    awaitingEntry
        ? { label: AWAITING_LESSON_ENTRY_LABEL, variant: 'warning' }
        : {
              label: getLessonStatusLabel(status),
              variant: getLessonStatusVariant(status),
          };
export const AWAITING_LESSON_ENTRY_DESCRIPTION =
    'Instruktor albo biuro zapisze, czy jazda się odbyła. Odbyta jazda doliczy się do Twoich godzin praktyki.';

/** The banner's lesson across every course, and whether the backend says it already ended unrecorded. */
export const getNextLessonBanner = (
    courses: MyCourse[],
): { lesson: DrivingLesson; awaitingEntry: boolean } | null => {
    const course = findNearestLessonCourse(courses);
    if (!course?.nextLesson) return null;

    return {
        lesson: course.nextLesson,
        awaitingEntry: course.nextLessonAwaitingSchoolConfirmation,
    };
};

/** A lesson past its end but still SCHEDULED would read as a future appointment with its own date. */
export const formatLessonLabel = (
    lesson: DrivingLesson | null,
    awaitingSchoolConfirmation = false,
): string => {
    if (!lesson) return 'Brak zaplanowanej lekcji';
    if (awaitingSchoolConfirmation) return AWAITING_LESSON_ENTRY_LABEL;

    return `${formatDateTime(toLessonDateTime(lesson, lesson.startTime))} · ${lesson.instructorName}`;
};

/** First aid hours are a legal subset of the theory total, not a block added on top of it. */
export const getCombinedTheoryProgress = (
    theory: ProgressPart,
    firstAid: ProgressPart,
): ProgressPart => ({
    done: theory.done + firstAid.done,
    required: theory.required + firstAid.required,
});

export interface PracticeProgressSegments {
    used: number;
    reserved: number;
    usedWithReserved: number;
    usedPercent: number;
    reservedSegmentPercent: number;
}

// Shared used, reserved and limit math, so the course-list card and the course
// detail page read the same numbers rather than two independently computed
// ones. `used` falls back to `done` for an older backend response.
export const getPracticeProgressSegments = (
    progress: PracticeProgress,
): PracticeProgressSegments => {
    const used = progress.used ?? progress.done;
    const reserved = progress.reserved ?? 0;
    const usedWithReserved = used + reserved;

    const usedPercent = clampPercent(calculatePercent(used, progress.required));
    const usedWithReservedPercent = clampPercent(
        calculatePercent(usedWithReserved, progress.required),
    );
    const reservedSegmentPercent = Math.max(
        0,
        usedWithReservedPercent - usedPercent,
    );

    return {
        used,
        reserved,
        usedWithReserved,
        usedPercent,
        reservedSegmentPercent,
    };
};
