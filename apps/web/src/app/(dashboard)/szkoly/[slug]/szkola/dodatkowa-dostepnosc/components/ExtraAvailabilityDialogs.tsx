import { AlertTriangle, Save } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { NoticeBox } from '@/components/NoticeBox';
import { Button } from '@/components/ui/button';

import { SCHOOL_HOURS_WARNING_COPY } from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
import { formatPracticeHours } from '@/lib/formatters/number';
import { schoolRoutes } from '@/lib/routes';
import type { TimeRange } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralize-pl';

import type {
    ExtraAvailabilityConfirmation,
    ExtraAvailabilityExistingTermConflict,
    ExtraAvailabilityVacationConflict,
} from './extra-availability-editor-helpers';
import { getSuggestedHours } from './extra-availability-editor-helpers';

interface ExtraAvailabilityVacationConflictDialogProps {
    schoolSlug: string;
    conflict: ExtraAvailabilityVacationConflict | null;
    onClose: () => void;
}

export const ExtraAvailabilityVacationConflictDialog = ({
    schoolSlug,
    conflict,
    onClose,
}: ExtraAvailabilityVacationConflictDialogProps) => (
    <ConfirmDialog
        open={conflict !== null}
        onOpenChange={(open) => {
            if (open) return;
            onClose();
        }}
        contentClassName="sm:max-w-2xl"
        title="Najpierw usuń urlop"
        description={
            <div className="w-full space-y-4 text-left text-sm">
                {conflict && (
                    <>
                        <div className="w-full rounded-md border p-4">
                            <p className="font-bold">
                                {formatDate(conflict.date, {
                                    long: true,
                                })}
                            </p>
                            <p className="text-muted-foreground mt-1">
                                Wybrany zakres: {conflict.from} - {conflict.to}
                            </p>
                        </div>

                        <div className="bg-destructive/10 text-danger-text w-full space-y-3 rounded-md p-4">
                            <div className="flex gap-3">
                                <AlertTriangle
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <div className="space-y-1">
                                    <p className="font-bold">
                                        Ten termin wypada w czasie zaplanowanego
                                        urlopu.
                                    </p>
                                    <p>
                                        Usuń najpierw urlop albo niedostępność z
                                        tego dnia, a potem dodaj dodatkowy
                                        termin pracy.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                {conflict.vacations.map((vacation) => (
                                    <div
                                        key={`${vacation.date}-${vacation.from}-${vacation.to}-${vacation.note}`}
                                        className="bg-background/80 w-full rounded-lg p-3"
                                    >
                                        <p className="font-bold">
                                            {formatDate(vacation.date, {
                                                long: true,
                                            })}
                                        </p>
                                        <p className="text-xs">
                                            {vacation.from} - {vacation.to}
                                            {vacation.note
                                                ? ` · ${vacation.note}`
                                                : ''}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        }
        cancelLabel="Wróć"
        confirmLabel="Przejdź do urlopów"
        confirmHref={`${schoolRoutes.mySchedule.format({ schoolSlug })}#urlopy`}
    />
);

interface ExtraAvailabilityExistingTermConflictDialogProps {
    conflict: ExtraAvailabilityExistingTermConflict | null;
    onClose: () => void;
}

export const ExtraAvailabilityExistingTermConflictDialog = ({
    conflict,
    onClose,
}: ExtraAvailabilityExistingTermConflictDialogProps) => (
    <ConfirmDialog
        open={conflict !== null}
        onOpenChange={(open) => {
            if (open) return;
            onClose();
        }}
        contentClassName="sm:max-w-2xl"
        title="Ten termin już częściowo istnieje"
        description={
            <div className="w-full space-y-4 text-left text-sm">
                {conflict && (
                    <>
                        <div className="w-full rounded-md border p-4">
                            <p className="font-bold">
                                {formatDate(conflict.date, {
                                    long: true,
                                })}
                            </p>
                            <p className="text-muted-foreground mt-1">
                                Wybrany zakres: {conflict.from} - {conflict.to}
                            </p>
                        </div>

                        <div className="bg-destructive/10 text-danger-text w-full space-y-3 rounded-md p-4">
                            <div className="flex gap-3">
                                <AlertTriangle
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <div className="space-y-1">
                                    <p className="font-bold">
                                        Wybrany zakres pokrywa się z innym
                                        dodatkowym terminem.
                                    </p>
                                    <p>
                                        Zmień godziny albo usuń wcześniejszy
                                        wpis z listy dodatkowych terminów.
                                        Dzięki temu w grafiku nie pojawią się
                                        zdublowane zakresy.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                {conflict.existingTerms.map((term) => (
                                    <div
                                        key={`${term.date}-${term.from}-${term.to}-${term.note}`}
                                        className="bg-background/80 w-full rounded-lg p-3"
                                    >
                                        <p className="font-bold">
                                            {formatDate(term.date, {
                                                long: true,
                                            })}
                                        </p>
                                        <p className="text-xs">
                                            {term.from} - {term.to}
                                            {term.note ? ` · ${term.note}` : ''}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        }
        cancelLabel="Wróć"
    />
);

interface ExtraAvailabilityConfirmationDialogProps {
    confirmation: ExtraAvailabilityConfirmation | null;
    pending: boolean;
    onApplySuggestedRange: (range: TimeRange) => void;
    onClose: () => void;
    onConfirm: () => void;
}

export const ExtraAvailabilityConfirmationDialog = ({
    confirmation,
    pending,
    onApplySuggestedRange,
    onClose,
    onConfirm,
}: ExtraAvailabilityConfirmationDialogProps) => (
    <ConfirmDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
            if (open) return;
            onClose();
        }}
        // The body scrolls on its own so the buttons stay on screen.
        contentClassName="overflow-hidden sm:max-w-2xl"
        title="Potwierdzić dodatkowy termin?"
        description={
            <div className="max-h-[calc(100vh-12rem)] w-full space-y-4 overflow-y-auto pr-1 text-left text-sm">
                {confirmation && (
                    <>
                        <div className="w-full rounded-md border p-4">
                            <p className="font-bold">
                                {formatDate(confirmation.date, {
                                    long: true,
                                })}
                            </p>
                            <p className="text-muted-foreground mt-1">
                                Wybrany zakres: {confirmation.requestedFrom} -{' '}
                                {confirmation.requestedTo}
                                {' · '}
                                {formatPracticeHours(
                                    confirmation.requestedHours,
                                )}
                            </p>

                            {confirmation.savedRanges.length > 0 ? (
                                <div className="mt-3 space-y-2">
                                    <p className="font-bold">
                                        Do zapisu:{' '}
                                        {formatCountPl(
                                            confirmation.savedRanges.length,
                                            {
                                                one: 'zakres',
                                                few: 'osobne zakresy',
                                                many: 'osobnych zakresów',
                                            },
                                        )}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {confirmation.savedRanges.map(
                                            (range) => (
                                                <span
                                                    key={`${range.from}-${range.to}`}
                                                    className="bg-muted rounded-md px-2 py-1 text-xs"
                                                >
                                                    {range.from} - {range.to}
                                                </span>
                                            ),
                                        )}
                                    </div>
                                    <p className="text-muted-foreground">
                                        Realny dodatkowy czas:{' '}
                                        {formatPracticeHours(
                                            confirmation.savedHours,
                                        )}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-danger-text mt-3 font-bold">
                                    Brak dodatkowych godzin do zapisania poza
                                    standardowym grafikiem.
                                </p>
                            )}
                        </div>

                        {confirmation.schoolHoursWarning && (
                            <NoticeBox
                                variant="warning"
                                size="sm"
                                title={
                                    SCHOOL_HOURS_WARNING_COPY[
                                        confirmation.schoolHoursWarning.kind
                                    ]
                                }
                                description="Ten wpis otwiera ten dzień tylko dla Twoich jazd; standardowe godziny pracy szkoły zostają bez zmian."
                            />
                        )}

                        {confirmation.overlapPreview && (
                            <div className="bg-destructive/10 text-danger-text w-full space-y-3 rounded-md p-4">
                                <div className="flex gap-3">
                                    <AlertTriangle
                                        className="mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <div className="space-y-1">
                                        <p className="font-bold">
                                            Wybrany zakres nachodzi na
                                            standardowy grafik.
                                        </p>
                                        <p>
                                            Po pominięciu zwykłej dostępności
                                            realnie zostaje{' '}
                                            {formatPracticeHours(
                                                getSuggestedHours(
                                                    confirmation.overlapPreview
                                                        .suggestedRanges,
                                                ),
                                            )}{' '}
                                            dodatkowego czasu. Formularz zapisze
                                            tylko skorygowane fragmenty.
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <p className="font-bold">
                                        Standardowe zakresy pokrycia
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {confirmation.overlapPreview.overlappingWeeklyRanges.map(
                                            (range) => (
                                                <span
                                                    key={`${range.from}-${range.to}`}
                                                    className="bg-background/80 rounded-md px-2 py-1 text-xs"
                                                >
                                                    {range.from} - {range.to}
                                                </span>
                                            ),
                                        )}
                                    </div>
                                </div>

                                {confirmation.overlapPreview.isFullyCovered ? (
                                    <p className="font-bold">
                                        Cały wybrany zakres mieści się już w
                                        standardowym grafiku, więc nie zostanie
                                        utworzony duplikat.
                                    </p>
                                ) : (
                                    confirmation.overlapPreview.suggestedRanges
                                        .length > 0 && (
                                        <div className="space-y-2">
                                            <p className="font-bold">
                                                Możesz zawęzić formularz do
                                                jednego zakresu
                                            </p>
                                            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                                                {confirmation.overlapPreview.suggestedRanges.map(
                                                    (range) => (
                                                        <Button
                                                            key={`${range.from}-${range.to}`}
                                                            type="button"
                                                            variant="outline"
                                                            className="w-full sm:w-auto"
                                                            onClick={() =>
                                                                onApplySuggestedRange(
                                                                    range,
                                                                )
                                                            }
                                                        >
                                                            {range.from} -{' '}
                                                            {range.to}
                                                        </Button>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        }
        cancelLabel="Wróć"
        confirmLabel={
            <>
                {!pending && <Save className="size-4" />}
                Zapisz termin
            </>
        }
        onConfirm={onConfirm}
        pending={pending}
        confirmDisabled={!confirmation?.savedRanges.length}
    />
);
