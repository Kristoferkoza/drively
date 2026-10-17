import Link from 'next/link';

import { CalendarPlus, UserRoundCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { appendQueryString, schoolRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { FirstLessonPlanningStudent } from '../../(students)/lib/schemas';
import { isPastDue } from '../lib/operations-inbox-params';
import { OperationsQueueCard } from './OperationsQueueCard';
import { QueueStudentRow } from './QueueStudentRow';

const FIRST_LESSON_PLANNING_LIMIT = 4;

const getStudentLessonsHref = (schoolSlug: string, courseUuid: string) =>
    schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid,
        tab: 'lekcje',
    });

// The roster filter backed by the same predicate as this queue.
const getFirstLessonListHref = (schoolSlug: string) =>
    appendQueryString(
        schoolRoutes.students.format({ schoolSlug }),
        'postep=first_lesson_pending',
    );

export const FirstLessonPlanningCard = ({
    schoolSlug,
    students,
    totalCount,
    marker,
}: {
    schoolSlug: string;
    students: FirstLessonPlanningStudent[];
    totalCount: number;
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => (
    <OperationsQueueCard
        title="Pierwsza jazda"
        marker={marker}
        description="Kursanci z instruktorem, ale bez zaplanowanego startu praktyki"
        icon={CalendarPlus}
        iconColor="yellow"
        fullList={{
            href: getFirstLessonListHref(schoolSlug),
            label: 'Pełna lista',
        }}
        items={students}
        totalCount={totalCount}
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
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Badge
                            variant={
                                isPastDue(student.dueAt, new Date())
                                    ? 'destructive'
                                    : 'default'
                            }
                            className="w-fit shrink-0"
                        >
                            {student.daysSinceInstructorAssigned === 0
                                ? 'Dzisiaj przypisany'
                                : `${formatDaysPl(student.daysSinceInstructorAssigned)} od przypisania`}
                        </Badge>
                        <Button asChild size="sm" icon={CalendarPlus}>
                            <Link
                                href={appendQueryString(
                                    getStudentLessonsHref(
                                        schoolSlug,
                                        student.uuid,
                                    ),
                                    'planuj=1',
                                )}
                            >
                                Zaplanuj
                            </Link>
                        </Button>
                    </div>
                }
            />
        )}
    </OperationsQueueCard>
);
