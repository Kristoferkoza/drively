import { notFound } from 'next/navigation';

import { Building2 } from 'lucide-react';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { AvailabilityWeeklyEditor } from '../../dostepnosc/components/AvailabilityWeeklyEditor';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { updateSchoolAvailabilityAction } from '../../lib/availability-actions';
import { getSchoolAvailability } from '../../lib/api';

export default async function SchoolAvailabilityPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, {
        requireAny: ['canManageAvailability', 'canEditSchoolSettings'],
    });
    const availability = await getSchoolAvailability(uuid);
    if (!availability) notFound();

    return (
        <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                <div className="bg-muted flex size-10 items-center justify-center rounded-full">
                    <Building2 className="size-5" aria-hidden="true" />
                </div>
                <div>
                    <h2 className="font-semibold">Dostępność szkoły</h2>
                    <p className="text-muted-foreground text-sm">
                        Te godziny są sprawdzane przed dostępnością instruktora przy
                        planowaniu lekcji.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <AvailabilityWeeklyEditor
                    schoolUuid={uuid}
                    title="Tygodniowe godziny pracy szkoły"
                    description="Zaznacz dni, w których szkoła przyjmuje jazdy, i ustaw podstawowy zakres godzin."
                    availability={availability.schoolAvailability}
                    action={updateSchoolAvailabilityAction}
                />

                <Card>
                    <CardHeader>
                        <CardTitle>Podgląd godzin szkoły</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <WeeklyAvailabilityHours
                            availability={availability.schoolAvailability}
                            showClosedDays
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
