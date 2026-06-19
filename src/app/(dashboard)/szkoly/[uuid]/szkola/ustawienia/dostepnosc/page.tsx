import { notFound } from 'next/navigation';

import { Building2 } from 'lucide-react';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { AvailabilityDateExceptionsEditor } from '../../dostepnosc/components/AvailabilityDateExceptionsEditor';
import { AvailabilityWeeklyEditor } from '../../dostepnosc/components/AvailabilityWeeklyEditor';
import { getSchoolAccessOrNotFound } from '../../../lib/access';
import { getSchoolAvailability } from '../../../lib/api';
import {
    updateSchoolAvailabilityAction,
    updateSchoolAvailabilityDateExceptionsAction,
} from '../../../lib/availability-actions';

export default async function SchoolAvailabilityPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['schoolAvailabilityManage'],
    });
    const availability = await getSchoolAvailability(uuid);
    if (!availability) notFound();

    return (
        <div className="space-y-4">
            <div className="bg-card flex items-start gap-3 rounded-2xl border p-4">
                <div className="bg-muted flex size-10 items-center justify-center rounded-full">
                    <Building2 className="size-5" aria-hidden="true" />
                </div>
                <div>
                    <h2 className="font-bold">Dostępność szkoły</h2>
                    <p className="text-muted-foreground text-sm">
                        Te godziny oraz zamknięcia są sprawdzane przed
                        dostępnością instruktora przy planowaniu lekcji.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="space-y-4">
                    <AvailabilityWeeklyEditor
                        schoolUuid={uuid}
                        title="Tygodniowe godziny pracy szkoły"
                        description="Zaznacz dni, w których szkoła przyjmuje jazdy, i ustaw podstawowy zakres godzin. Wyjątki dat nadpisują tygodniowy grafik."
                        availability={availability.schoolAvailability}
                        action={updateSchoolAvailabilityAction}
                    />

                    <AvailabilityDateExceptionsEditor
                        schoolUuid={uuid}
                        title="Zamknięcia i dodatkowe terminy"
                        description="Dodaj zamknięcie szkoły w konkretnym dniu albo jednorazowy dodatkowy zakres dostępności. Zapis zostanie zablokowany, jeśli zmiana koliduje z zaplanowaną lekcją."
                        emptyMessage="Brak wyjątków dostępności szkoły. Dodaj zamknięcie, święto albo dodatkowy termin, gdy tygodniowe godziny nie wystarczają."
                        exceptions={availability.schoolDateExceptions}
                        action={updateSchoolAvailabilityDateExceptionsAction}
                    />
                </div>

                <Card className="h-fit">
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
