import { notFound } from 'next/navigation';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getMyInstructorAvailability } from '../../lib/api';
import {
    updateMyAvailabilityAction,
    updateMyAvailabilityDateExceptionsAction,
} from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AvailabilityDateExceptionsEditor } from './components/AvailabilityDateExceptionsEditor';
import { AvailabilityWeeklyEditor } from './components/AvailabilityWeeklyEditor';

export default async function AvailabilityPage({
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
                    <h2 className="text-lg font-bold">Mój grafik</h2>
                    <p className="text-muted-foreground text-sm">
                        Ustaw tygodniowe godziny, urlopy, wyjątki i dodatkowe
                        terminy, w których można planować jazdy z Tobą.
                    </p>
                </div>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="space-y-4">
                        <AvailabilityWeeklyEditor
                            schoolUuid={uuid}
                            title="Tygodniowy grafik instruktora"
                            description="Zaznacz stałe dni pracy i podstawowy zakres godzin. Wyjątki dat nadpisują ten tygodniowy grafik."
                            availability={availability.weeklyAvailability}
                            action={updateMyAvailabilityAction}
                        />

                        <AvailabilityDateExceptionsEditor
                            schoolUuid={uuid}
                            title="Urlopy i wyjątki dat"
                            description="Dodaj urlop, niedostępność w konkretnym dniu albo dodatkowy jednorazowy termin dostępności. Zapis zostanie zablokowany, jeśli wyjątek koliduje z zaplanowaną lekcją."
                            emptyMessage="Brak wyjątków dostępności instruktora. Dodaj urlop albo dodatkowy termin, jeżeli tygodniowy grafik nie wystarcza."
                            exceptions={availability.dateExceptions}
                            action={updateMyAvailabilityDateExceptionsAction}
                        />
                    </div>

                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle>Aktualny podgląd</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <WeeklyAvailabilityHours
                                availability={availability.weeklyAvailability}
                                showClosedDays
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </SchoolProfileAreaShell>
    );
}
