import { notFound } from 'next/navigation';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getMyInstructorAvailability } from '../../lib/api';
import { updateMyAvailabilityAction } from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AvailabilityWeeklyEditor } from './components/AvailabilityWeeklyEditor';

export default async function MySchedulePage({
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
                        Ustaw stałą tygodniową dostępność instruktora jako
                        wiele slotów w ciągu dnia. Urlopy i jednorazowe
                        wyjątki są dostępne w osobnej zakładce.
                    </p>
                </div>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                    <AvailabilityWeeklyEditor
                        schoolUuid={uuid}
                        title="Tygodniowy grafik instruktora"
                        description="Zaznacz stałe dni pracy i dodaj jeden lub wiele slotów godzinowych. Urlopy oraz jednorazowe wyjątki nadpisują ten tygodniowy grafik."
                        availability={availability.weeklyAvailability}
                        action={updateMyAvailabilityAction}
                    />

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
