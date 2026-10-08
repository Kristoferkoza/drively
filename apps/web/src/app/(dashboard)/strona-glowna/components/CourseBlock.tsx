import Link from 'next/link';

import { AlertTriangle, Building2, Car } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { CourseClosureNote } from '@/app/(dashboard)/moje-kursy/components/CourseClosureNote';
import { CourseReviewForm } from '@/app/(dashboard)/moje-kursy/components/CourseReviewForm';
import { CourseReviewPreview } from '@/app/(dashboard)/moje-kursy/components/CourseReviewPreview';
import { ShareSchoolButton } from '@/app/(dashboard)/moje-kursy/components/ShareSchoolButton';
import { createMyCourseReviewAction } from '@/app/(dashboard)/moje-kursy/lib/actions/review';
import {
    buildAskSchoolHref,
    buildSchoolRecommendation,
    formatCourseTitle,
    formatLessonLabel,
    getCourseReviewView,
    getPracticeProgressSegments,
    getSchoolQuestions,
    isClosedCourse,
} from '@/app/(dashboard)/moje-kursy/lib/utils';
import { getDriverZonePanelData } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/active-course';
import { getDriverZoneMoves } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/next-moves';
import {
    calculatePercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';
import { myCourseRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralize-pl';

import { pickHomeMove } from '../lib/blocks';
import { HomeBlockCard } from './HomeBlockCard';

// The move comes from the driver zone's own calculation, so the two screens
// cannot disagree about what is outstanding. This one shows the first and counts
// the rest.
export const CourseBlock = async ({ marker = false }: { marker?: boolean }) => {
    const panel = await getDriverZonePanelData();

    // A failed fetch is not "no course". Saying nothing here would tell a
    // learner with an outstanding document that they have nothing to do.
    if (panel.failed) {
        return (
            <HomeBlockCard
                icon={AlertTriangle}
                eyebrow="Twój kurs"
                title="Nie udało się wczytać kursu"
                actionLabel="Otwórz moje kursy"
                actionHref={myCourseRoutes.list.format()}
                marker={marker}
            >
                <p className="text-muted-foreground mt-4 text-sm">
                    Dane kursu chwilowo nie odpowiadają. Odśwież stronę albo
                    otwórz listę kursów.
                </p>
            </HomeBlockCard>
        );
    }

    if (!panel.course) return null;

    const course = panel.course;

    // A graduate keeps the course, told how it ended; nothing is left to do in it.
    if (isClosedCourse(course)) {
        const schoolQuestions = getSchoolQuestions(course);
        const reviewView = getCourseReviewView(course);

        return (
            <HomeBlockCard
                icon={Car}
                eyebrow="Twój kurs"
                title={formatCourseTitle(course)}
                actionLabel="Otwórz kurs"
                actionHref={myCourseRoutes.details.format({
                    courseUuid: course.uuid,
                })}
                marker={marker}
            >
                <div className="mt-5 space-y-4">
                    {course.school?.name && (
                        <IconText
                            icon={Building2}
                            size="sm"
                            textClassName="text-muted-foreground wrap-break-word"
                            childrenAsText
                        >
                            {course.school.name}
                        </IconText>
                    )}
                    <CourseClosureNote course={course} />
                    {reviewView?.kind === 'preview' && (
                        <div className="space-y-2">
                            <p className="font-bold">Twoja opinia o kursie</p>
                            <CourseReviewPreview review={reviewView.review} />
                        </div>
                    )}
                    {reviewView?.kind === 'ask' && (
                        <div className="space-y-2">
                            <p className="font-bold">Jak oceniasz kurs?</p>
                            <CourseReviewForm
                                createReviewAction={createMyCourseReviewAction.bind(
                                    null,
                                    course.uuid,
                                )}
                            />
                        </div>
                    )}
                    {schoolQuestions.length > 0 && (
                        <div className="space-y-2">
                            <p className="font-bold">Co dalej w tej szkole</p>
                            <ul className="divide-border divide-y rounded-md border">
                                {schoolQuestions.map((question) => (
                                    <li
                                        key={question.key}
                                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                                    >
                                        <span className="text-sm wrap-break-word">
                                            {question.label}
                                        </span>
                                        <Link
                                            href={buildAskSchoolHref(
                                                course.uuid,
                                                question.message,
                                            )}
                                            className="focus-visible:focus-ring text-primary-text rounded-md text-sm font-bold underline"
                                        >
                                            Zapytaj szkołę
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {schoolQuestions.length > 0 && (
                        <ShareSchoolButton
                            schoolName={course.school.name}
                            text={buildSchoolRecommendation(course)}
                        />
                    )}
                </div>
            </HomeBlockCard>
        );
    }

    const { move, remaining } = pickHomeMove(
        getDriverZoneMoves({
            readiness: panel.readiness,
            course,
            now: new Date(),
        }),
    );

    // The same used-hours figure the course list and the course card show.
    const { used } = getPracticeProgressSegments(course.progress.practice);
    const required = course.progress.practice.required;
    const percent = calculatePercent(used, required);
    const nextLessonLabel = course.nextLesson
        ? formatLessonLabel(
              course.nextLesson,
              course.nextLessonAwaitingSchoolConfirmation,
          )
        : null;

    return (
        <HomeBlockCard
            icon={Car}
            eyebrow="Twój kurs"
            title={formatCourseTitle(course)}
            actionLabel={move ? move.actionLabel : 'Otwórz kurs'}
            actionHref={
                move
                    ? move.href
                    : myCourseRoutes.details.format({ courseUuid: course.uuid })
            }
            marker={marker}
        >
            <div className="mt-5 space-y-4">
                {course.school?.name && (
                    <IconText
                        icon={Building2}
                        size="sm"
                        textClassName="text-muted-foreground wrap-break-word"
                        childrenAsText
                    >
                        {course.school.name}
                    </IconText>
                )}

                {move && (
                    <div className="border-marker space-y-1 border-l-2 pl-3">
                        <p className="font-bold wrap-break-word">
                            {move.title}
                        </p>
                        <p className="text-muted-foreground text-sm wrap-break-word">
                            {move.reason}
                        </p>
                        {move.officialLink && (
                            <a
                                href={move.officialLink.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="focus-visible:focus-ring text-primary-text inline-block rounded-md text-sm font-bold underline"
                            >
                                {move.officialLink.label}
                            </a>
                        )}
                    </div>
                )}

                {required > 0 && (
                    <div className="space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="text-muted-foreground text-sm tabular-nums">
                                Wykorzystane godziny: {formatNumber(used)} /{' '}
                                {formatNumber(required)}
                            </span>
                            <span className="font-heading text-info-text text-lg font-bold tabular-nums">
                                {formatPercent(percent)}
                            </span>
                        </div>
                        <Progress
                            value={percent}
                            aria-label={`Postęp jazd praktycznych: ${formatPercent(percent)}`}
                        />
                    </div>
                )}

                {nextLessonLabel ? (
                    <Badge
                        variant={
                            course.nextLessonAwaitingSchoolConfirmation
                                ? 'warning'
                                : 'pending'
                        }
                        className="max-w-full text-left leading-snug whitespace-normal"
                    >
                        {nextLessonLabel}
                    </Badge>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        Brak zaplanowanej najbliższej jazdy.
                    </p>
                )}

                {remaining > 0 && (
                    <Link
                        href={myCourseRoutes.details.format({
                            courseUuid: course.uuid,
                        })}
                        className="focus-visible:focus-ring text-primary-text inline-block rounded-md text-sm font-bold underline"
                    >
                        Zobacz{' '}
                        {formatCountPl(remaining, {
                            one: 'pozostałe zadanie',
                            few: 'pozostałe zadania',
                            many: 'pozostałych zadań',
                        })}
                    </Link>
                )}
            </div>
        </HomeBlockCard>
    );
};
