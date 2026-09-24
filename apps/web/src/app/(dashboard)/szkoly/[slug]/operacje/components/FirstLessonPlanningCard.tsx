import Link from 'next/link';

import { CalendarPlus, UserRoundCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { FirstLessonPlanningStudent } from '../../(students)/lib/schemas';
import { OperationsQueueCard } from './OperationsQueueCard';
import { QueueStudentRow } from './QueueStudentRow';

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
}) => (
    <OperationsQueueCard
        title="Pierwsza jazda"
        marker={marker}
        description="Kursanci z instruktorem, ale bez zaplanowanego startu praktyki"
        icon={CalendarPlus}
        iconColor="yellow"
        headerAction={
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
        items={students}
        limit={FIRST_LESSON_PLANNING_LIMIT}
        itemKey={(student) => student.uuid}
        empty={{
            icon: UserRoundCheck,
            title: 'Brak zaległych pierwszych jazd',
            description:
                'Kursanci z przypisanym instruktorem i bez pierwszej lekcji pojawią się tutaj, żeby biuro szybko zaplanowało start praktyki.',
        }}
        moreSuffix="do zaplanowania"
    >
        {(student) => (
            <QueueStudentRow
                href={getStudentLessonsHref(schoolSlug, student.uuid)}
                fullName={student.fullName}
                courseLabel={
                    student.courseLabel || `Kurs kat. ${student.category}`
                }
                detailIcon={UserRoundCheck}
                detail={`Instruktor: ${student.assignedInstructorName}`}
                phoneNumber={student.phoneNumber}
                badges={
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
                }
            />
        )}
    </OperationsQueueCard>
);
