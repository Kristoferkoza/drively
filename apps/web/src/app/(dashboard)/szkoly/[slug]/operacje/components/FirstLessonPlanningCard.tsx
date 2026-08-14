import Link from 'next/link';

import { CalendarPlus, PhoneCall, UserRoundCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralizePl';

import type { FirstLessonPlanningStudent } from '../../(students)/lib/schemas';
import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const FIRST_LESSON_PLANNING_LIMIT = 4;

const getStudentLessonsHref = (schoolSlug: string, courseUuid: string) =>
    schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid,
        tab: 'lekcje',
    });

export const FirstLessonPlanningCard = ({
    schoolSlug,
    students,
    marker,
}: {
    schoolSlug: string;
    students: FirstLessonPlanningStudent[];
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => {
    const visibleStudents = students.slice(0, FIRST_LESSON_PLANNING_LIMIT);
    const moreCount = Math.max(0, students.length - visibleStudents.length);

    return (
        <DashboardCardWrapper
            title="Pierwsza jazda"
            marker={marker}
            description="Kursanci z instruktorem, ale bez zaplanowanego startu praktyki"
            icon={CalendarPlus}
            iconColor="yellow"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.lessonTab.format({
                            schoolSlug,
                            tab: 'nadchodzace',
                        })}
                    >
                        Zaplanuj
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleStudents.length === 0 ? (
                <EmptyState
                    icon={UserRoundCheck}
                    title="Brak zaległych pierwszych jazd"
                    description="Kursanci z przypisanym instruktorem i bez pierwszej lekcji pojawią się tutaj, żeby biuro szybko zaplanowało start praktyki."
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleStudents.map((student) => (
                        <div
                            key={student.uuid}
                            className="bg-muted/50 rounded-md px-4 py-3"
                        >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 space-y-2">
                                    <div className="space-y-1">
                                        <Link
                                            href={getStudentLessonsHref(
                                                schoolSlug,
                                                student.uuid,
                                            )}
                                            className="hover:text-primary-text block truncate text-sm font-bold transition-colors"
                                        >
                                            {student.fullName}
                                        </Link>
                                        <p className="text-muted-foreground truncate text-xs">
                                            {student.courseLabel ||
                                                `Kurs kat. ${student.category}`}
                                        </p>
                                    </div>

                                    <div className="text-muted-foreground space-y-1 text-xs">
                                        <IconText
                                            icon={UserRoundCheck}
                                            iconClassName="size-3"
                                            className="truncate"
                                        >
                                            Instruktor:{' '}
                                            {student.assignedInstructorName}
                                        </IconText>

                                        {student.phoneNumber && (
                                            <IconText
                                                icon={PhoneCall}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                <a
                                                    href={`tel:${student.phoneNumber.replace(/\s/g, '')}`}
                                                    className="hover:text-primary-text transition-colors"
                                                >
                                                    {student.phoneNumber}
                                                </a>
                                            </IconText>
                                        )}
                                    </div>
                                </div>

                                <Badge
                                    variant={
                                        student.daysSinceInstructorAssigned > 3
                                            ? 'destructive'
                                            : 'secondary'
                                    }
                                    className="w-fit shrink-0"
                                >
                                    {student.daysSinceInstructorAssigned === 0
                                        ? 'Dzisiaj przypisany'
                                        : `${formatDaysPl(student.daysSinceInstructorAssigned)} od przypisania`}
                                </Badge>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary-text mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej do zaplanowania
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
