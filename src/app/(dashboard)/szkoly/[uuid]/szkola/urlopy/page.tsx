import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getMyInstructorAvailability } from '../../lib/api';
import { updateMyAvailabilityDateExceptionsAction } from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AvailabilityDateExceptionsEditor } from '../moj-grafik/components/AvailabilityDateExceptionsEditor';

export default async function VacationsPage({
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
                    <h2 className="text-lg font-bold">Urlopy</h2>
                    <p className="text-muted-foreground text-sm">
                        Dodawaj jednorazowe urlopy, niedostępności i wyjątkowe
                        terminy dostępności, które nadpisują tygodniowy grafik.
                    </p>
                </div>

                <AvailabilityDateExceptionsEditor
                    schoolUuid={uuid}
                    title="Urlopy i wyjątki dat"
                    description="Dodaj urlop, niedostępność w konkretnym dniu albo dodatkowy jednorazowy termin dostępności. Zapis zostanie zablokowany, jeśli wyjątek koliduje z zaplanowaną lekcją."
                    emptyMessage="Brak wyjątków dostępności instruktora. Dodaj urlop albo dodatkowy termin, jeżeli tygodniowy grafik nie wystarcza."
                    exceptions={availability.dateExceptions}
                    action={updateMyAvailabilityDateExceptionsAction}
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
