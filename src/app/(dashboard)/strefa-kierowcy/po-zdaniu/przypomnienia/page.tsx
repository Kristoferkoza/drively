import type { Metadata } from 'next';

import {
    AlarmClock,
    CheckCircle2,
    PauseCircle,
    PlayCircle,
    Trash2,
} from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import { DatePicker } from '@/components/date-picker';
import { SingleSelect } from '@/components/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { formatDate } from '@/lib/formatters/date';
import { driverZoneRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralizePl';

import {
    completeReminder,
    createReminder,
    deleteReminder,
    toggleReminder,
} from '../../lib/actions';
import { getDriverZoneReminders } from '../../lib/api';
import type {
    DriverZoneReminder,
    DriverZoneReminderType,
} from '../../lib/schemas';

export const metadata: Metadata = {
    title: 'Przypomnienia kierowcy - Strefa kierowcy',
};

const REMINDER_TYPES: { value: DriverZoneReminderType; label: string }[] = [
    { value: 'OC_INSURANCE', label: 'OC' },
    { value: 'TECHNICAL_INSPECTION', label: 'Przegląd techniczny' },
    { value: 'TIRE_CHANGE', label: 'Wymiana opon' },
    { value: 'MEDICAL_EXAM', label: 'Badanie lekarskie' },
    { value: 'LICENSE_EXPIRY', label: 'Ważność prawa jazdy' },
    { value: 'OTHER', label: 'Inny termin' },
];

const REPEAT_INTERVALS = [
    { value: '', label: 'Bez powtarzania' },
    { value: '6', label: 'Co 6 miesięcy' },
    { value: '12', label: 'Co 12 miesięcy' },
    { value: '24', label: 'Co 24 miesiące' },
];

const getReminderTypeLabel = (type: DriverZoneReminderType): string =>
    REMINDER_TYPES.find((item) => item.value === type)?.label ?? type;

const getRepeatLabel = (months: number | null): string => {
    if (!months) return '';
    if (months === 1) return 'Powtarzaj co miesiąc';
    return `Powtarzaj co ${months} mies.`;
};

const getReminderStatus = (reminder: DriverZoneReminder) => {
    if (reminder.completedAt) {
        return { label: 'Zrobione', variant: 'success' as const };
    }
    if (!reminder.isActive) {
        return { label: 'Wstrzymane', variant: 'default' as const };
    }
    return { label: 'Aktywne', variant: 'success' as const };
};

const ReminderCreateForm = () => (
    <Card>
        <CardHeader>
            <CardTitle>Nowe przypomnienie</CardTitle>
        </CardHeader>
        <CardContent>
            <form action={createReminder} className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="title">Nazwa</Label>
                        <Input
                            id="title"
                            name="title"
                            placeholder="np. OC samochodu"
                            required
                        />
                    </div>
                    <SingleSelect
                        id="reminderType"
                        name="reminderType"
                        label="Typ terminu"
                        options={REMINDER_TYPES}
                        defaultValue="OC_INSURANCE"
                        showClearOption={false}
                    />
                    <div className="space-y-2">
                        <Label htmlFor="dueDate">Termin</Label>
                        <DatePicker id="dueDate" name="dueDate" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="notifyDaysBefore">
                            Przypomnij ile dni wcześniej
                        </Label>
                        <Input
                            id="notifyDaysBefore"
                            name="notifyDaysBefore"
                            type="number"
                            min={0}
                            max={60}
                            defaultValue={7}
                        />
                    </div>
                    <SingleSelect
                        id="repeatIntervalMonths"
                        name="repeatIntervalMonths"
                        label="Powtarzanie"
                        options={REPEAT_INTERVALS.filter(
                            (interval) => interval.value,
                        )}
                        placeholder="Bez powtarzania"
                        defaultValue=""
                        clearOptionText="Bez powtarzania"
                    />
                    <div className="space-y-2 lg:col-span-2">
                        <Label htmlFor="note">Notatka</Label>
                        <Textarea
                            id="note"
                            name="note"
                            placeholder="np. Sprawdzić ofertę ubezpieczenia i termin w dowodzie rejestracyjnym."
                            rows={3}
                        />
                    </div>
                </div>
                <div className="flex justify-end">
                    <Button type="submit">Dodaj przypomnienie</Button>
                </div>
            </form>
        </CardContent>
    </Card>
);

const ReminderCard = ({ reminder }: { reminder: DriverZoneReminder }) => {
    const status = getReminderStatus(reminder);
    const toggleAction = toggleReminder.bind(
        null,
        reminder.uuid,
        !reminder.isActive,
    );
    const completeAction = completeReminder.bind(null, reminder.uuid);
    const deleteAction = deleteReminder.bind(null, reminder.uuid);
    const repeatLabel = getRepeatLabel(reminder.repeatIntervalMonths);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                        <CardTitle>{reminder.title}</CardTitle>
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="default">
                                {getReminderTypeLabel(reminder.reminderType)}
                            </Badge>
                            <Badge variant="default">
                                Termin: {formatDate(reminder.dueDate)}
                            </Badge>
                            <Badge variant="default">
                                {reminder.notifyDaysBefore === 0
                                    ? 'W dniu terminu'
                                    : `${formatCountPl(
                                          reminder.notifyDaysBefore,
                                          {
                                              one: 'dzień',
                                              few: 'dni',
                                              many: 'dni',
                                          },
                                      )} wcześniej`}
                            </Badge>
                            {repeatLabel ? (
                                <Badge variant="default">{repeatLabel}</Badge>
                            ) : null}
                        </div>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {reminder.note ? (
                    <p className="text-muted-foreground text-sm">
                        {reminder.note}
                    </p>
                ) : null}
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    {!reminder.completedAt ? (
                        <form action={completeAction}>
                            <Button
                                type="submit"
                                variant="outline"
                                className="w-full sm:w-auto"
                            >
                                <CheckCircle2
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Oznacz jako zrobione
                            </Button>
                        </form>
                    ) : null}
                    {!reminder.completedAt ? (
                        <form action={toggleAction}>
                            <Button
                                type="submit"
                                variant="outline"
                                className="w-full sm:w-auto"
                            >
                                {reminder.isActive ? (
                                    <PauseCircle
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <PlayCircle
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                )}
                                {reminder.isActive ? 'Wstrzymaj' : 'Wznów'}
                            </Button>
                        </form>
                    ) : null}
                    <form action={deleteAction}>
                        <Button
                            type="submit"
                            variant="ghost"
                            className="w-full sm:w-auto"
                        >
                            <Trash2
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Usuń
                        </Button>
                    </form>
                </div>
            </CardContent>
        </Card>
    );
};

export default async function DriverZoneRemindersPage() {
    const reminders = await getDriverZoneReminders();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={AlarmClock}
                title="Przypomnienia kierowcy"
                description="Zapisz terminy OC, przeglądu, wymiany opon, badań albo ważności prawa jazdy. Przypomnienia trafiają do wspólnej skrzynki powiadomień."
                iconColor="green"
                backLinkHref={driverZoneRoutes.afterPassing.format()}
                backLinkText="Wróć do sekcji Po zdaniu"
            />

            <ReminderCreateForm />

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Moje przypomnienia</h2>
                    <p className="text-muted-foreground text-sm">
                        Aktywne przypomnienia są sprawdzane cyklicznie. Gdy
                        termin zbliży się do wybranego progu, Drivingo doda wpis
                        w skrzynce powiadomień.
                    </p>
                </div>

                {reminders.length > 0 ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {reminders.map((reminder) => (
                            <ReminderCard
                                key={reminder.uuid}
                                reminder={reminder}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title="Nie masz jeszcze przypomnień"
                        description="Dodaj pierwszy termin, żeby Drivingo przypominało Ci o ważnych sprawach po zdanym egzaminie."
                        icon={AlarmClock}
                        variant="compact"
                    />
                )}
            </section>
        </div>
    );
}
