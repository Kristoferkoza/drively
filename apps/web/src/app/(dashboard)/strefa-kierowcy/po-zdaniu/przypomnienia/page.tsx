import type { Metadata } from 'next';

import {
    AlarmClock,
    CheckCircle2,
    PauseCircle,
    PlayCircle,
} from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { driverZoneRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralize-pl';

import { ConfirmDeleteButton } from '../../components/ConfirmDeleteButton';
import { PendingActionButton } from '../../components/PendingActionButton';
import {
    completeReminder,
    deleteReminder,
    toggleReminder,
} from '../../lib/actions/reminders';
import { getDriverZoneReminders } from '../../lib/api';
import type { DriverZoneReminder } from '../../lib/schemas';
import { ReminderCreateForm } from './components/ReminderCreateForm';
import { getReminderTypeLabel } from './components/reminder-options';

export const metadata: Metadata = {
    title: 'Przypomnienia kierowcy - Strefa kierowcy',
};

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
                            {repeatLabel && (
                                <Badge variant="default">{repeatLabel}</Badge>
                            )}
                        </div>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {reminder.note && (
                    <p className="text-muted-foreground text-sm">
                        {reminder.note}
                    </p>
                )}
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    {!reminder.completedAt && (
                        <form action={completeAction}>
                            <PendingActionButton
                                variant="outline"
                                className="w-full sm:w-auto"
                            >
                                <CheckCircle2
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Oznacz jako zrobione
                            </PendingActionButton>
                        </form>
                    )}
                    {!reminder.completedAt && (
                        <form action={toggleAction}>
                            <PendingActionButton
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
                            </PendingActionButton>
                        </form>
                    )}
                    <ConfirmDeleteButton
                        action={deleteAction}
                        title="Usunąć przypomnienie?"
                        description="Przypomnienie zostanie trwale usunięte i nie dostaniesz już o nim powiadomienia. Tej operacji nie można cofnąć."
                        confirmLabel="Usuń przypomnienie"
                    />
                </div>
            </CardContent>
        </Card>
    );
};

const DriverZoneRemindersPage = async () => {
    const reminders = await getDriverZoneReminders();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Przypomnienia kierowcy"
                description="Zapisz terminy OC, przeglądu, wymiany opon, badań albo ważności prawa jazdy. Przypomnienia trafiają do wspólnej skrzynki powiadomień."
                backLinkHref={driverZoneRoutes.afterPassing.format()}
                backLinkText="Wróć do sekcji Po zdaniu"
            />

            <ReminderCreateForm />

            <section className="space-y-4">
                <div className="space-y-1">
                    <Heading level={2}>Moje przypomnienia</Heading>
                    <p className="text-muted-foreground text-sm">
                        Aktywne przypomnienia są sprawdzane cyklicznie. Gdy
                        termin zbliży się do wybranego progu, {BRAND_NAME} doda
                        wpis w skrzynce powiadomień.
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
                        description={`Dodaj pierwszy termin, żeby ${BRAND_NAME} przypominało Ci o ważnych sprawach po zdanym egzaminie.`}
                        icon={AlarmClock}
                        variant="compact"
                    />
                )}
            </section>
        </div>
    );
};

export default DriverZoneRemindersPage;
