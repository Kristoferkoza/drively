import { notFound } from 'next/navigation';

import { Clock } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { updateMyAvailabilityAction } from '../lib/availability-actions';
import { getMyInstructorAvailability } from '../lib/api';
import { AvailabilityWeeklyEditor } from './components/AvailabilityWeeklyEditor';

export default async function AvailabilityPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, {
        requireAny: ['canTeachLessons', 'canManageAvailability'],
    });
    const availability = await getMyInstructorAvailability(uuid);
    if (!availability) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Moja dostępność"
                description="Ustaw tygodniowe godziny, w których można planować jazdy z Tobą. Urlopy i wyjątki dat obsługuje już backendowy model dostępności."
                icon={Clock}
                iconColor="green"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <AvailabilityWeeklyEditor
                    schoolUuid={uuid}
                    title="Tygodniowy grafik instruktora"
                    description="W pierwszej wersji edytor obsługuje jeden zakres godzin na dzień. Backend zapisuje go jako realne sloty dostępności instruktora."
                    availability={availability.weeklyAvailability}
                    action={updateMyAvailabilityAction}
                />

                <Card>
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
    );
}
