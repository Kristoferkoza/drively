import Link from 'next/link';

import { AlertTriangle, Save } from 'lucide-react';

import { NoticeBox } from '@/components/NoticeBox';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { SCHOOL_HOURS_WARNING_COPY } from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';
import type { TimeRange } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralizePl';

import type {
    ExtraAvailabilityConfirmation,
    ExtraAvailabilityExistingTermConflict,
    ExtraAvailabilityVacationConflict,
} from './extraAvailabilityEditorHelpers';
import {
    formatHours,
    getSuggestedHours,
} from './extraAvailabilityEditorHelpers';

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
    <AlertDialog
        open={conflict !== null}
        onOpenChange={(open) => {
            if (open) return;
            onClose();
        }}
    >
        <AlertDialogContent className="sm:max-w-2xl">
            <AlertDialogHeader className="justify-items-stretch text-left">
                <AlertDialogTitle>Najpierw usuń urlop</AlertDialogTitle>
                <AlertDialogDescription asChild>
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
                                        Wybrany zakres: {conflict.from} -{' '}
                                        {conflict.to}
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
                                                Ten termin wypada w czasie
                                                zaplanowanego urlopu.
                                            </p>
                                            <p>
                                                Usuń najpierw urlop albo
                                                niedostępność z tego dnia, a
                                                potem dodaj dodatkowy termin
                                                pracy.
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
                                                    {vacation.from} -{' '}
                                                    {vacation.to}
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
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Wróć</AlertDialogCancel>
                <Button asChild size="sm">
                    <Link
                        href={`${schoolRoutes.mySchedule.format({
                            schoolSlug,
                        })}#urlopy`}
                    >
                        Przejdź do urlopów
                    </Link>
                </Button>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);

interface ExtraAvailabilityExistingTermConflictDialogProps {
    conflict: ExtraAvailabilityExistingTermConflict | null;
    onClose: () => void;
}

export const ExtraAvailabilityExistingTermConflictDialog = ({
    conflict,
    onClose,
}: ExtraAvailabilityExistingTermConflictDialogProps) => (
    <AlertDialog
        open={conflict !== null}
        onOpenChange={(open) => {
            if (open) return;
            onClose();
        }}
    >
        <AlertDialogContent className="sm:max-w-2xl">
            <AlertDialogHeader className="justify-items-stretch text-left">
                <AlertDialogTitle>
                    Ten termin już częściowo istnieje
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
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
                                        Wybrany zakres: {conflict.from} -{' '}
                                        {conflict.to}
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
                                                Wybrany zakres pokrywa się z
                                                innym dodatkowym terminem.
                                            </p>
                                            <p>
                                                Zmień godziny albo usuń
                                                wcześniejszy wpis z listy
                                                dodatkowych terminów. Dzięki
                                                temu w grafiku nie pojawią się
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
                                                    {term.note
                                                        ? ` · ${term.note}`
                                                        : ''}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Wróć</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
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
    <AlertDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
            if (open) return;
            onClose();
        }}
    >
        <AlertDialogContent className="max-h-[calc(100vh-2rem)] overflow-hidden sm:max-w-2xl">
            <AlertDialogHeader className="min-h-0 justify-items-stretch text-left">
                <AlertDialogTitle>
                    Potwierdzić dodatkowy termin?
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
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
                                        Wybrany zakres:{' '}
                                        {confirmation.requestedFrom} -{' '}
                                        {confirmation.requestedTo}
                                        {' · '}
                                        {formatHours(
                                            confirmation.requestedHours,
                                        )}{' '}
                                        h
                                    </p>

                                    {confirmation.savedRanges.length > 0 ? (
                                        <div className="mt-3 space-y-2">
                                            <p className="font-bold">
                                                Do zapisu:{' '}
                                                {formatCountPl(
                                                    confirmation.savedRanges
                                                        .length,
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
                                                            {range.from} -{' '}
                                                            {range.to}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                            <p className="text-muted-foreground">
                                                Realny dodatkowy czas:{' '}
                                                {formatHours(
                                                    confirmation.savedHours,
                                                )}{' '}
                                                h
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-danger-text mt-3 font-bold">
                                            Brak dodatkowych godzin do zapisania
                                            poza standardowym grafikiem.
                                        </p>
                                    )}
                                </div>

                                {confirmation.schoolHoursWarning && (
                                    <NoticeBox
                                        variant="warning"
                                        size="sm"
                                        title={
                                            SCHOOL_HOURS_WARNING_COPY[
                                                confirmation.schoolHoursWarning
                                                    .kind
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
                                                    Po pominięciu zwykłej
                                                    dostępności realnie zostaje{' '}
                                                    {formatHours(
                                                        getSuggestedHours(
                                                            confirmation
                                                                .overlapPreview
                                                                .suggestedRanges,
                                                        ),
                                                    )}{' '}
                                                    h dodatkowego czasu.
                                                    Formularz zapisze tylko
                                                    skorygowane fragmenty.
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
                                                            {range.from} -{' '}
                                                            {range.to}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        </div>

                                        {confirmation.overlapPreview
                                            .isFullyCovered ? (
                                            <p className="font-bold">
                                                Cały wybrany zakres mieści się
                                                już w standardowym grafiku, więc
                                                nie zostanie utworzony duplikat.
                                            </p>
                                        ) : (
                                            confirmation.overlapPreview
                                                .suggestedRanges.length > 0 && (
                                                <div className="space-y-2">
                                                    <p className="font-bold">
                                                        Możesz zawęzić formularz
                                                        do jednego zakresu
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
                                                                    {range.from}{' '}
                                                                    - {range.to}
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
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>Wróć</AlertDialogCancel>
                <AlertDialogAction
                    onClick={onConfirm}
                    disabled={pending || !confirmation?.savedRanges.length}
                >
                    {pending ? <Spinner /> : <Save className="size-4" />}
                    Zapisz termin
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);
