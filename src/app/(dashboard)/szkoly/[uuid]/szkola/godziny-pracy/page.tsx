import { notFound } from 'next/navigation';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolAvailability } from '../../lib/api';
import {
    updateSchoolAvailabilityAction,
    updateSchoolAvailabilityDateExceptionsAction,
} from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AvailabilityDateExceptionsEditor } from '../moj-grafik/components/AvailabilityDateExceptionsEditor';
import { AvailabilityWeeklyEditor } from '../moj-grafik/components/AvailabilityWeeklyEditor';

export default async function SchoolWorkingHoursPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['schoolAvailabilityManage'],
    });
    const availability = await getSchoolAvailability(uuid);
    if (!availability) notFound();

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={access.permissions}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Godziny pracy</h2>
                    <p className="text-muted-foreground text-sm">
                        Skonfiguruj tygodniowe godziny szkoły jako jeden lub
                        wiele slotów w ciągu dnia oraz dni, w których szkoła jest
                        zamknięta albo wyjątkowo dostępna.
                    </p>
                </div>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="space-y-4">
                        <AvailabilityWeeklyEditor
                            schoolUuid={uuid}
                            title="Tygodniowe godziny pracy szkoły"
                            description="Zaznacz dni, w których szkoła przyjmuje jazdy, i dodaj jeden lub wiele slotów godzinowych. Wyjątki dat nadpisują tygodniowy grafik."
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
        </SchoolProfileAreaShell>
    );
}
