import Link from 'next/link';

import { Clock, PhoneCall, UserRoundPlus } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralizePl';

import type { SchoolWaitingInstructorStudent } from '../../(students)/lib/schemas';
import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const WAITING_INSTRUCTOR_LIMIT = 4;

const getStudentInstructorHref = (schoolSlug: string, courseUuid: string) =>
    schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid,
        tab: 'instruktor',
    });

const getWaitEstimateBadgeVariant = (
    level: SchoolWaitingInstructorStudent['waitEstimate']['level'],
): BadgeVariant => {
    if (level === 'VERY_LONG') return 'destructive';
    if (level === 'LONG' || level === 'MEDIUM') return 'warning';
    if (level === 'SHORT') return 'success';
    return 'secondary';
};

export const WaitingInstructorDashboardCard = ({
    schoolSlug,
    students,
    marker,
}: {
    schoolSlug: string;
    students: SchoolWaitingInstructorStudent[];
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => {
    const visibleStudents = students.slice(0, WAITING_INSTRUCTOR_LIMIT);
    const moreCount = Math.max(0, students.length - visibleStudents.length);

    return (
        <DashboardCardWrapper
            title="Kolejka do instruktora"
            marker={marker}
            description="Aktywni kursanci bez faktycznie przypisanego instruktora"
            icon={UserRoundPlus}
            iconColor="navy"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.studentsWaitingInstructor.format({
                            schoolSlug,
                        })}
                    >
                        Kolejka
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleStudents.length === 0 ? (
                <EmptyState
                    icon={UserRoundPlus}
                    title="Brak kursantów w kolejce"
                    description="Kursanci bez przypisanego instruktora pojawią się tutaj od razu po aktywacji kursu."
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
                                            href={getStudentInstructorHref(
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

                                    <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
                                        <IconText
                                            icon={Clock}
                                            size="xs"
                                            className="min-w-0"
                                        >
                                            <span className="truncate">
                                                {formatDaysPl(
                                                    student.waitingDays,
                                                )}{' '}
                                                · {student.waitingForLabel}
                                            </span>
                                        </IconText>

                                        {student.phoneNumber && (
                                            <IconText
                                                icon={PhoneCall}
                                                size="xs"
                                                className="min-w-0"
                                            >
                                                <a
                                                    href={`tel:${student.phoneNumber.replace(/\s/g, '')}`}
                                                    className="hover:text-primary-text truncate transition-colors"
                                                >
                                                    {student.phoneNumber}
                                                </a>
                                            </IconText>
                                        )}
                                    </div>
                                </div>

                                <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                                    <Badge
                                        variant={getWaitEstimateBadgeVariant(
                                            student.waitEstimate.level,
                                        )}
                                        className="w-fit"
                                    >
                                        {student.waitEstimate.label}
                                    </Badge>
                                    {student.activeProposal && (
                                        <Badge
                                            variant="pending"
                                            className="w-fit"
                                        >
                                            Propozycja wysłana
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary-text mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej w kolejce
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
