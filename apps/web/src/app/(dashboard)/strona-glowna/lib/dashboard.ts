import type { LucideIcon } from 'lucide-react';
import { BookOpen, Calendar, ClipboardList, Search } from 'lucide-react';

import { formatDateTime } from '@/lib/formatters/date';
import { calculatePercent, formatNumber } from '@/lib/formatters/number';
import { myCourseRoutes, searchRoutes, theoryRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';
import { formatCountPl, pluralizePl } from '@/utils/pluralizePl';

import type { MyCourse } from '../../moje-kursy/lib/schemas';
import {
    formatCourseTitle,
    getCourseNextLessonDate,
} from '../../moje-kursy/lib/utils';
import type { TheorySummary } from '../../teoria/lib/theory-summary';

export interface HomeQuickAction {
    icon: LucideIcon;
    label: string;
    description: string;
    href: string;
}

interface HomeDrivingProgress {
    courseTitle: string | null;
    schoolName: string | null;
    hoursCompleted: number;
    totalHours: number;
    nextLessonLabel: string | null;
    actionHref: string;
    actionLabel: string;
}

export interface HomeDashboardData {
    progressSummary: string;
    theory: {
        questionsCompleted: number;
        totalQuestions: number;
        accuracy: number;
        mistakesCount: number;
    };
    driving: HomeDrivingProgress;
    quickActions: HomeQuickAction[];
}

const findPrimaryCourse = (courses: MyCourse[]): MyCourse | null => {
    const activeCourses = courses.filter((course) =>
        isActiveCourseStatus(course.status),
    );

    const courseWithNearestLesson = activeCourses.reduce<MyCourse | null>(
        (nearest, course) => {
            const currentDate = getCourseNextLessonDate(course);
            if (!currentDate) return nearest;

            const nearestDate = nearest
                ? getCourseNextLessonDate(nearest)
                : null;
            if (!nearestDate || currentDate.getTime() < nearestDate.getTime()) {
                return course;
            }

            return nearest;
        },
        null,
    );

    if (courseWithNearestLesson) return courseWithNearestLesson;
    if (activeCourses.length > 0) return activeCourses[0];
    if (courses.length > 0) return courses[0];

    return null;
};

const getNextLessonLabel = (course: MyCourse): string | null => {
    const nextLessonDate = getCourseNextLessonDate(course);
    if (!nextLessonDate || !course.nextLesson) return null;

    return `${formatDateTime(nextLessonDate)} · ${course.nextLesson.instructorName}`;
};

const getDrivingProgress = (
    primaryCourse: MyCourse | null,
): HomeDrivingProgress => {
    if (!primaryCourse) {
        return {
            courseTitle: null,
            schoolName: null,
            hoursCompleted: 0,
            totalHours: 0,
            nextLessonLabel: null,
            actionHref: searchRoutes.categoryPicker.format(),
            actionLabel: 'Znajdź kurs',
        };
    }

    return {
        courseTitle: formatCourseTitle(primaryCourse),
        schoolName: primaryCourse.school.name,
        hoursCompleted: primaryCourse.progress.practice.done,
        totalHours: primaryCourse.progress.practice.required,
        nextLessonLabel: getNextLessonLabel(primaryCourse),
        actionHref: myCourseRoutes.details.format({
            courseUuid: primaryCourse.uuid,
        }),
        actionLabel: 'Zobacz kurs',
    };
};

const getProgressSummary = (
    primaryCourse: MyCourse | null,
    theorySummary: TheorySummary,
): string => {
    if (primaryCourse) {
        const nextLessonDate = getCourseNextLessonDate(primaryCourse);
        if (nextLessonDate) {
            return `Najbliższa jazda: ${formatDateTime(nextLessonDate)}.`;
        }

        const { done, required } = primaryCourse.progress.practice;
        if (required > 0) {
            return `Kurs ${formatCourseTitle(primaryCourse)}: ${done}/${required} godzin praktyki.`;
        }

        return `Masz aktywny kurs ${formatCourseTitle(primaryCourse)}.`;
    }

    if (theorySummary.answeredQuestions > 0) {
        return `Masz ${formatNumber(theorySummary.answeredQuestions)} ${pluralizePl(
            theorySummary.answeredQuestions,
            {
                one: 'rozwiązane pytanie',
                few: 'rozwiązane pytania',
                many: 'rozwiązanych pytań',
            },
        )} teorii.`;
    }

    return 'Zacznij od wyboru kursu albo pierwszej sesji teorii.';
};

const getTheoryDescription = (summary: TheorySummary): string => {
    if (summary.totalQuestions <= 0) return 'Dashboard teorii';

    const percent = calculatePercent(
        summary.answeredQuestions,
        summary.totalQuestions,
    );

    return `${percent}% pytań rozwiązanych`;
};

const getCourseAction = (primaryCourse: MyCourse | null): HomeQuickAction => {
    if (!primaryCourse) {
        return {
            icon: Search,
            label: 'Znajdź kurs',
            description: 'Wybierz kategorię i szkołę',
            href: searchRoutes.categoryPicker.format(),
        };
    }

    return {
        icon: ClipboardList,
        label: 'Moje kursy',
        description: primaryCourse.nextLesson
            ? 'Sprawdź najbliższą jazdę'
            : 'Sprawdź status kursu',
        href: myCourseRoutes.details.format({ courseUuid: primaryCourse.uuid }),
    };
};

export const buildHomeDashboardData = ({
    courses,
    theorySummary,
}: {
    courses: MyCourse[];
    theorySummary: TheorySummary;
}): HomeDashboardData => {
    const primaryCourse = findPrimaryCourse(courses);

    return {
        progressSummary: getProgressSummary(primaryCourse, theorySummary),
        theory: {
            questionsCompleted: theorySummary.answeredQuestions,
            totalQuestions: theorySummary.totalQuestions,
            accuracy: theorySummary.accuracy,
            mistakesCount: theorySummary.mistakesCount,
        },
        driving: getDrivingProgress(primaryCourse),
        quickActions: [
            {
                icon: BookOpen,
                label: 'Ucz się teorii',
                description: getTheoryDescription(theorySummary),
                href: theoryRoutes.dashboard.format(),
            },
            getCourseAction(primaryCourse),
            {
                icon: Calendar,
                label: 'Historia egzaminów',
                description: theorySummary.examAttemptsCount
                    ? `${formatCountPl(theorySummary.examAttemptsCount, {
                          one: 'próba',
                          few: 'próby',
                          many: 'prób',
                      })} w historii`
                    : 'Rozwiąż pierwszy egzamin',
                href: theoryRoutes.examHistory.format(),
            },
        ],
    };
};
