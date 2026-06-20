import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import {
    getMyInstructorAvailability,
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api';
import {
    createMyAvailabilityDateExceptionsAction,
    deleteMyAvailabilityDateExceptionAction,
    previewMyAvailabilityDateExceptionsAction,
} from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { VacationLeaveEditor } from './components/VacationLeaveEditor';

export default async function VacationsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['instructorAvailabilityManage'],
    });
    const [availability, schedulingOptions, upcomingLessons] =
        await Promise.all([
            getMyInstructorAvailability(uuid),
            getSchoolLessonSchedulingOptions(uuid),
            getSchoolLessons(uuid, {
                status: 'SCHEDULED',
                scope: 'upcoming',
                limit: 200,
            }),
        ]);
    if (!availability) notFound();

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={access.permissions}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Urlopy</h2>
                    <p className="text-muted-foreground text-sm">
                        Dodaj urlop jako zakres dni. Dodatkowe jednorazowe
                        terminy pracy są dostępne w osobnej zakładce, żeby nie
                        mieszać niedostępności z dodatkowymi godzinami.
                    </p>
                </div>

                <VacationLeaveEditor
                    schoolUuid={uuid}
                    exceptions={availability.dateExceptions}
                    weeklyAvailability={availability.weeklyAvailability}
                    upcomingLessons={upcomingLessons.items}
                    schedulingOptions={schedulingOptions}
                    createAction={createMyAvailabilityDateExceptionsAction}
                    deleteAction={deleteMyAvailabilityDateExceptionAction}
                    previewAction={previewMyAvailabilityDateExceptionsAction}
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
