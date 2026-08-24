import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatIsoDate } from '@/lib/formatters/date';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    createInstructorAvailabilityDateExceptionsAction,
    deleteInstructorAvailabilityDateExceptionAction,
    previewInstructorAvailabilityDateExceptionsAction,
} from '../../lib/availability-actions';
import { VacationLeaveEditor } from '../../szkola/urlopy/components/VacationLeaveEditor';
import type { StaffMemberDetails } from '../lib/schemas';

interface StaffDateExceptionsCardProps {
    schoolSlug: string;
    instructorUuid: string;
    dateExceptions: StaffMemberDetails['dateExceptions'];
    weeklyAvailability: StaffMemberDetails['weeklyAvailability'];
    upcomingLessons: DrivingLesson[];
    schedulingOptions: LessonSchedulingOptions | null;
    canManage: boolean;
}

const StaffDateExceptionsReadOnlyCard = ({
    dateExceptions,
}: {
    dateExceptions: StaffMemberDetails['dateExceptions'];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Wyjątki i urlopy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
            {dateExceptions.length > 0 ? (
                dateExceptions.map((item) => (
                    <div
                        key={
                            item.uuid ??
                            `${formatIsoDate(item.date)}-${item.from}`
                        }
                        className="border-b pb-2 last:border-0 last:pb-0"
                    >
                        <div className="font-bold">
                            <DateTime date={item.date} />
                        </div>
                        <div className="text-muted-foreground">
                            {item.from}-{item.to} ·{' '}
                            {item.isAvailable ? 'Dostępny' : 'Niedostępny'}
                        </div>
                        {item.note && (
                            <div className="text-muted-foreground mt-1">
                                {item.note}
                            </div>
                        )}
                    </div>
                ))
            ) : (
                <EmptyState
                    icon={CalendarOff}
                    title="Brak wyjątków dostępności"
                    variant="inline"
                />
            )}
        </CardContent>
    </Card>
);

// QA-WEB-002: office with `canManageAvailability` records a colleague's
// absence from the staff card instead of only being able to view it. Own
// exceptions stay editable exclusively from "Mój grafik" (`isSelf` is
// excluded by the caller), same split as `StaffBranchesCard`.
export const StaffDateExceptionsCard = ({
    schoolSlug,
    instructorUuid,
    dateExceptions,
    weeklyAvailability,
    upcomingLessons,
    schedulingOptions,
    canManage,
}: StaffDateExceptionsCardProps) => {
    if (!canManage) {
        return (
            <StaffDateExceptionsReadOnlyCard dateExceptions={dateExceptions} />
        );
    }

    return (
        <VacationLeaveEditor
            schoolSlug={schoolSlug}
            exceptions={dateExceptions}
            weeklyAvailability={weeklyAvailability}
            upcomingLessons={upcomingLessons}
            schedulingOptions={schedulingOptions}
            createAction={createInstructorAvailabilityDateExceptionsAction.bind(
                null,
                instructorUuid,
            )}
            deleteAction={deleteInstructorAvailabilityDateExceptionAction.bind(
                null,
                instructorUuid,
            )}
            previewAction={previewInstructorAvailabilityDateExceptionsAction.bind(
                null,
                instructorUuid,
            )}
        />
    );
};
