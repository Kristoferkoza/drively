import Link from 'next/link';

import {
    BookOpen,
    Building2,
    Calendar,
    Clock,
    MessageSquare,
    Phone,
    User,
} from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { CourseStatusBadge } from '@/components/status';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { formatTheoryAndFirstAidHours } from '@/lib/course-first-aid-hours';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { myCourseRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';
import { safeGet } from '@/utils/safe-get';

import { COURSE_INSTRUCTOR_PROPOSAL_ANCHOR } from '../lib/course-paths';
import type { MyCourse } from '../lib/schemas';
import {
    formatCourseTitle,
    formatLessonLabel,
    getCombinedTheoryProgress,
    getSchoolContact,
    type SchoolContactKind,
} from '../lib/utils';
import { CourseClosureNote } from './CourseClosureNote';
import { CourseInfoStat } from './CourseInfoStat';
import { CoursePracticeProgressRow } from './CoursePracticeProgressRow';
import { CourseProgressRow } from './CourseProgressRow';

// The list's short button; the course page's card spells the thread out.
const CONTACT_LABELS: Record<SchoolContactKind, string> = {
    thread: 'Skontaktuj się',
    email: 'Napisz e-mail',
    phone: 'Zadzwoń do szkoły',
};

export const CourseCard = ({ course }: { course: MyCourse }) => {
    const isActive = isActiveCourseStatus(course.status);
    const title = formatCourseTitle(course);
    const hasPendingInstructorProposal =
        course.instructorAssignmentProposals.some(
            (proposal) => proposal.isActive,
        );
    const contact = getSchoolContact(course);
    const contactLabel = contact && safeGet(CONTACT_LABELS, contact.kind);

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
                                <Heading level={2} size="sm">
                                    {title}
                                </Heading>

                                <CourseStatusBadge status={course.status} />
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

                        {contact && contactLabel && (
                            <Button size="xs" variant="ghost" asChild>
                                {contact.kind === 'thread' ? (
                                    <Link href={contact.href}>
                                        {contactLabel}
                                    </Link>
                                ) : (
                                    <a href={contact.href}>{contactLabel}</a>
                                )}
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
                        <Link
                            href={`${myCourseRoutes.details.format({ courseUuid: course.uuid })}#${COURSE_INSTRUCTOR_PROPOSAL_ANCHOR}`}
                            className="text-primary-text inline-flex items-center font-bold underline-offset-4 hover:underline max-sm:min-h-11"
                        >
                            <IconText
                                as="span"
                                icon={MessageSquare}
                                className="gap-1"
                                iconClassName="size-3"
                            >
                                Propozycja instruktora
                            </IconText>
                        </Link>
                    )}
                </div>

                <div className="grid gap-3 text-sm md:grid-cols-3">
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
                </div>

                <div className="grid gap-3 border-t pt-4 md:grid-cols-2">
                    <CourseProgressRow
                        icon={BookOpen}
                        label="Teoria"
                        progress={getCombinedTheoryProgress(
                            course.progress.theory,
                            course.progress.firstAid,
                        )}
                        // First aid is a legal subset of theory
                        // hours, not a separate block next to it.
                        caption={formatTheoryAndFirstAidHours(
                            course.progress.theory,
                            course.progress.firstAid,
                        )}
                    />
                    <CoursePracticeProgressRow
                        progress={course.progress.practice}
                    />
                </div>
            </CardContent>
        </Card>
    );
};
