import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getMyInstructorAvailability } from '../../lib/api';
import {
    createMyAvailabilityDateExceptionsAction,
    deleteMyAvailabilityDateExceptionAction,
    previewMyAvailabilityDateExceptionsAction,
} from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { ExtraAvailabilityEditor } from './components/ExtraAvailabilityEditor';

export default async function ExtraAvailabilityPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['instructorAvailabilityManage'],
    });
    const availability = await getMyInstructorAvailability(uuid);
    if (!availability) notFound();

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={access.permissions}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">
                        Dodatkowa dostępność
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Dodaj pojedynczy termin pracy poza standardowym grafikiem
                        instruktora. Formularz pokaże podsumowanie i ostrzeże,
                        jeśli wybrany zakres nachodzi na zwykłą dostępność.
                    </p>
                </div>

                <ExtraAvailabilityEditor
                    schoolUuid={uuid}
                    exceptions={availability.dateExceptions}
                    createAction={createMyAvailabilityDateExceptionsAction}
                    deleteAction={deleteMyAvailabilityDateExceptionAction}
                    previewAction={previewMyAvailabilityDateExceptionsAction}
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
