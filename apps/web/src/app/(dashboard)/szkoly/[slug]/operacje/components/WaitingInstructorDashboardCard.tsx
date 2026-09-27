import Link from 'next/link';

import { Clock, UserRoundPlus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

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
    marker,
}: {
    schoolSlug: string;
    students: SchoolWaitingInstructorStudent[];
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => (
    <OperationsQueueCard
        title="Kolejka do instruktora"
        marker={marker}
        description="Aktywni kursanci bez faktycznie przypisanego instruktora"
        icon={UserRoundPlus}
        iconColor="navy"
        headerAction={
            <Button variant="outline" size="sm" asChild>
                <Link
                    href={schoolRoutes.studentsWaitingInstructor.format({
                        schoolSlug,
                    })}
                >
                    Pełna lista oczekujących
                </Link>
            </Button>
        }
        items={students}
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
