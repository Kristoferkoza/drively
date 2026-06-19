import Link from 'next/link';

import { CalendarClock, PhoneCall, UserCheck, Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { formatDateTime } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import type { InstructorDashboardStudent } from '../../(students)/lib/schemas';
import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const MY_STUDENTS_LIMIT = 4;

const getPracticePercent = (student: InstructorDashboardStudent) =>
    Math.min(
        100,
        Math.round((student.practice.done / student.practice.required) * 100),
    );

export const MyStudentsCard = ({
    schoolUuid,
    students,
}: {
    schoolUuid: string;
    students: InstructorDashboardStudent[];
}) => {
    const visibleStudents = students.slice(0, MY_STUDENTS_LIMIT);
    const moreCount = Math.max(0, students.length - visibleStudents.length);

    return (
        <DashboardCardWrapper
            title="Moi kursanci"
            description="Aktywne kursy przypisane do Ciebie"
            schoolUuid={schoolUuid}
            icon={Users}
            iconColor="blue"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.students.format({
                            schoolUuid,
                        })}
                    >
                        Lista kursantów
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleStudents.length === 0 ? (
                <EmptyState
                    icon={UserCheck}
                    title="Brak przypisanych kursantów"
                    description="Gdy biuro przypisze Ci kursanta, pojawi się tutaj z postępem jazd i najbliższą lekcją."
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleStudents.map((student) => {
                        const practicePercent = getPracticePercent(student);

                        return (
                            <div
                                key={student.uuid}
                                className="bg-muted/50 rounded-md px-4 py-3"
                            >
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 space-y-1">
                                            <Link
                                                href={schoolRoutes.student.format(
                                                    {
                                                        schoolUuid,
                                                        courseUuid:
                                                            student.uuid,
                                                    },
                                                )}
                                                className="hover:text-primary block truncate text-sm font-bold transition-colors"
                                            >
                                                {student.fullName}
                                            </Link>
                                            <p className="text-muted-foreground truncate text-xs">
                                                {student.courseLabel ||
                                                    `Kurs kat. ${student.category}`}
                                            </p>
                                        </div>

                                        <Badge
                                            variant="primary"
                                            className="w-fit shrink-0"
                                        >
                                            Kat. {student.category}
                                        </Badge>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-3 text-xs">
                                            <span className="text-muted-foreground">
                                                Jazdy
                                            </span>
                                            <span className="font-bold">
                                                {student.practice.done}/
                                                {student.practice.required} h
                                            </span>
                                        </div>
                                        <Progress
                                            value={practicePercent}
                                            aria-label={`Jazdy: ${practicePercent}%`}
                                        />
                                    </div>

                                    <div className="text-muted-foreground space-y-1 text-xs">
                                        <IconText
                                            icon={CalendarClock}
                                            iconClassName="size-3"
                                            className="truncate"
                                        >
                                            {student.nextLessonAt
                                                ? `Najbliższa jazda: ${formatDateTime(
                                                      student.nextLessonAt,
                                                  )}`
                                                : 'Brak zaplanowanej jazdy'}
                                        </IconText>

                                        {student.phoneNumber && (
                                            <IconText
                                                icon={PhoneCall}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                <a
                                                    href={`tel:${student.phoneNumber}`}
                                                    className="hover:text-primary transition-colors"
                                                >
                                                    {student.phoneNumber}
                                                </a>
                                            </IconText>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej przypisanych
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
