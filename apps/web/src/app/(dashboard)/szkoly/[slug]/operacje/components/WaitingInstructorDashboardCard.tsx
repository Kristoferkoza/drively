import { Clock, UserRoundPlus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { schoolRoutes } from '@/lib/routes';
import { getWaitEstimateVariant } from '@/lib/status/instructor-assignment';
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { SchoolWaitingInstructorStudent } from '../../(students)/lib/schemas';
import { OperationsQueueCard } from './OperationsQueueCard';
import { QueueStudentRow } from './QueueStudentRow';

const WAITING_INSTRUCTOR_LIMIT = 4;

const getStudentInstructorHref = (schoolSlug: string, courseUuid: string) =>
    schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid,
        tab: 'instruktor',
    });

export const WaitingInstructorDashboardCard = ({
    schoolSlug,
    students,
    totalCount,
    marker,
}: {
    schoolSlug: string;
    students: SchoolWaitingInstructorStudent[];
    totalCount: number;
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => (
    <OperationsQueueCard
        title="Kolejka do instruktora"
        marker={marker}
        description="Aktywni kursanci, którym nie przypisano jeszcze instruktora"
        icon={UserRoundPlus}
        iconColor="navy"
        fullList={{
            href: schoolRoutes.studentsWaitingInstructor.format({ schoolSlug }),
            label: 'Pełna lista oczekujących',
        }}
        items={students}
        totalCount={totalCount}
        limit={WAITING_INSTRUCTOR_LIMIT}
        itemKey={(student) => student.uuid}
        empty={{
            icon: UserRoundPlus,
            title: 'Brak kursantów w kolejce',
            description:
                'Kursanci bez przypisanego instruktora pojawią się tutaj od razu po aktywacji kursu.',
        }}
        moreSuffix="w kolejce"
    >
        {(student) => (
            <QueueStudentRow
                href={getStudentInstructorHref(schoolSlug, student.uuid)}
                fullName={student.fullName}
                courseLabel={
                    student.courseLabel || `Kurs kat. ${student.category}`
                }
                detailIcon={Clock}
                detail={`${formatDaysPl(student.waitingDays)} · ${student.waitingForLabel}`}
                phoneNumber={student.phoneNumber}
                badges={
                    <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                        <Badge
                            variant={getWaitEstimateVariant(
                                student.waitEstimate.level,
                            )}
                            className="w-fit"
                        >
                            {student.waitEstimate.label}
                        </Badge>
                        {student.activeProposal && (
                            <Badge variant="pending" className="w-fit">
                                Propozycja wysłana
                            </Badge>
                        )}
                    </div>
                }
            />
        )}
    </OperationsQueueCard>
);
