import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getMyInstructorAvailability } from '../../lib/api';
import { updateMyAvailabilityDateExceptionsAction } from '../../lib/availability-actions';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AvailabilityDateExceptionsEditor } from '../moj-grafik/components/AvailabilityDateExceptionsEditor';
import type {
    AvailabilityDateExceptionPresetKind,
} from '../moj-grafik/components/date-exceptions/dateExceptionHelpers';

const vacationAddPresets: {
    label: string;
    preset: AvailabilityDateExceptionPresetKind;
}[] = [
    {
        label: 'Dodaj urlop całodniowy',
        preset: 'full-day-leave',
    },
    {
        label: 'Dodaj niedostępność godzinową',
        preset: 'hourly-leave',
    },
    {
        label: 'Dodaj dodatkowy termin pracy',
        preset: 'extra-availability',
    },
];

const vacationRowLabels = {
    date: 'Dzień',
    from: 'Od',
    to: 'Do',
    type: 'Rodzaj wpisu',
    unavailable: 'Urlop / niedostępność',
    available: 'Dodatkowy termin pracy',
    note: 'Opis',
    notePlaceholder: 'Np. urlop, wizyta lekarska, dodatkowy dyżur',
    removeAriaLabel: 'Usuń wpis grafiku',
    fullDayShortcut: 'Ustaw jako urlop całodniowy',
};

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
                        Dodawaj całodniowe urlopy, krótsze niedostępności i
                        jednorazowe dodatkowe terminy pracy, które nadpisują
                        tygodniowy grafik.
                    </p>
                </div>

                <AvailabilityDateExceptionsEditor
                    schoolUuid={uuid}
                    title="Urlopy i jednorazowe zmiany grafiku"
                    description="Najczęściej dodasz tutaj całodniowy urlop albo krótszą niedostępność. Dodatkowy termin pracy zostawiamy jako wyjątek na dni poza standardowym grafikiem. Zapis zostanie zablokowany, jeśli wpis koliduje z zaplanowaną lekcją."
                    emptyMessage="Brak urlopów i jednorazowych zmian grafiku. Dodaj urlop całodniowy, krótszą niedostępność albo dodatkowy termin pracy."
                    exceptions={availability.dateExceptions}
                    action={updateMyAvailabilityDateExceptionsAction}
                    addPresets={vacationAddPresets}
                    rowLabels={vacationRowLabels}
                    saveButtonLabel="Zapisz urlopy"
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
