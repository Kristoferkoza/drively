import Link from 'next/link';

import {
    BookOpen,
    Building2,
    Calendar,
    Clock,
    CreditCard,
    MessageSquare,
    Phone,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    CoursePaymentStatusBadge,
    CourseStatusBadge,
} from '@/components/status';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { myCourseRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';
import { getPaymentStatusLabel } from '@/lib/status/payments';

import type { MyCourse } from '../lib/schemas';
import {
    formatCourseTitle,
    formatLessonLabel,
    getCombinedTheoryProgress,
} from '../lib/utils';
import { CourseClosureNote } from './CourseClosureNote';
import { CourseInfoStat } from './CourseInfoStat';
import { CoursePracticeProgressRow } from './CoursePracticeProgressRow';
import { CourseProgressRow } from './CourseProgressRow';

export const CourseCard = ({ course }: { course: MyCourse }) => {
    const isActive = isActiveCourseStatus(course.status);
    const paymentStatus = course.payment?.status ?? 'MISSING';
    const title = formatCourseTitle(course);
    const hasPendingInstructorProposal =
        course.instructorAssignmentProposals.some(
            (proposal) => proposal.isActive,
        );
    const contactHref = course.school.email
        ? `mailto:${course.school.email}`
        : course.instructor.phone
          ? `tel:${course.instructor.phone.replace(/\s/g, '')}`
          : null;

    return (
        <Card variant={isActive ? 'summary' : 'default'}>
            <CardContent className="space-y-4 p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                        <div
                            className={cn(
                                'flex size-11 shrink-0 items-center justify-center rounded-md text-lg font-bold',
                                isActive
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground',
                            )}
                            aria-hidden="true"
                        >
                            {course.category}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="font-heading text-foreground text-base font-bold tracking-tight">
                                    {title}
                                </h2>

                                <CourseStatusBadge status={course.status} />
                                <CoursePaymentStatusBadge
                                    status={paymentStatus}
                                />
                            </div>

                            <IconText
                                icon={Building2}
                                className="text-muted-foreground gap-1 text-xs"
                                iconClassName="size-3"
                            >
                                {course.school.name}, {course.school.city}
                            </IconText>

                            <CourseClosureNote course={course} />
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                        <Button size="xs" variant="outline" asChild>
                            <Link
                                href={myCourseRoutes.details.format({
                                    courseUuid: course.uuid,
                                })}
                            >
                                Szczegóły
                            </Link>
                        </Button>

                        {contactHref && (
                            <Button size="xs" variant="ghost" asChild>
                                <a href={contactHref}>Skontaktuj się</a>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="bg-muted/50 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md px-3 py-2 text-sm">
                    <IconText
                        icon={User}
                        className="gap-1 font-bold"
                        iconClassName="size-3"
                    >
                        {course.instructor.name}
                    </IconText>

                    {course.instructor.phone && (
                        <IconText
                            icon={Phone}
                            className="gap-1 whitespace-nowrap"
                            iconClassName="size-3"
                        >
                            {course.instructor.phone}
                        </IconText>
                    )}

                    {hasPendingInstructorProposal && (
                        <IconText
                            icon={MessageSquare}
                            className="text-primary-text gap-1 font-bold"
                            iconClassName="size-3"
                        >
                            Propozycja instruktora
                        </IconText>
                    )}

                    {course.payment && (
                        <IconText
                            icon={CreditCard}
                            className="gap-1 whitespace-nowrap"
                            iconClassName="size-3"
                        >
                            {formatMoney(course.payment.amount)}
                        </IconText>
                    )}
                </div>

                <div className="grid gap-3 text-sm md:grid-cols-4">
                    <CourseInfoStat
                        icon={Calendar}
                        label="Start kursu"
                        value={formatDate(course.startedAt)}
                    />
                    <CourseInfoStat
                        icon={Clock}
                        label="Ostatnia lekcja"
                        value={formatDateTime(course.lastLessonAt)}
                    />
                    <CourseInfoStat
                        icon={Calendar}
                        label="Najbliższa lekcja"
                        value={formatLessonLabel(
                            course.nextLesson,
                            course.nextLessonAwaitingSchoolConfirmation,
                        )}
                    />
                    <CourseInfoStat
                        icon={CreditCard}
                        label="Płatność"
                        value={getPaymentStatusLabel(paymentStatus)}
                    />
                </div>

                <div className="grid gap-3 border-t pt-4 md:grid-cols-2">
                    <CourseProgressRow
                        icon={BookOpen}
                        label="Teoria"
                        progress={getCombinedTheoryProgress(
                            course.progress.theory,
                            course.progress.firstAid,
                        )}
                        // QA-WEB-086: first aid is a legal subset of theory
                        // hours, not a separate block next to it.
                        caption={`w tym pierwsza pomoc: ${course.progress.firstAid.done}/${course.progress.firstAid.required} godz.`}
                    />
                    <CoursePracticeProgressRow
                        progress={course.progress.practice}
                    />
                </div>
            </CardContent>
        </Card>
    );
};
