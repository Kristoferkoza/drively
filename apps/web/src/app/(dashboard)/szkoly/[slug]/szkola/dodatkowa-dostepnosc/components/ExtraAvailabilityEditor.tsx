'use client';

import { CalendarPlus } from 'lucide-react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { DatePicker } from '@/components/date-picker';
import { TimeInput } from '@/components/inputs/TimeInput';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { DateExceptionsHiddenFields } from '../../moj-grafik/components/date-exceptions/DateExceptionsHiddenFields';
import { PlannedDateExceptionsList } from '../../moj-grafik/components/date-exceptions/PlannedDateExceptionsList';
import {
    ExtraAvailabilityConfirmationDialog,
    ExtraAvailabilityExistingTermConflictDialog,
    ExtraAvailabilityVacationConflictDialog,
} from './ExtraAvailabilityDialogs';
import { getExtraAvailabilitySummaryLabel } from './extra-availability-editor-helpers';
import {
    useExtraAvailabilityEditor,
    type ExtraAvailabilityEditorProps,
    type ExtraAvailabilityField,
} from './use-extra-availability-editor';

export const ExtraAvailabilityEditor = ({
    schoolSlug,
    exceptions,
    schoolHours,
    createAction,
    deleteAction,
    previewAction,
    canManageLessons,
}: ExtraAvailabilityEditorProps) => {
    const {
        formRef,
        pending,
        date,
        setDate,
        from,
        setFrom,
        to,
        setTo,
        note,
        setNote,
        error,
        fieldError,
        confirmation,
        previewPending,
        vacationConflict,
        setVacationConflict,
        existingTermConflict,
        setExistingTermConflict,
        normalizedExceptions,
        plannedExtraAvailability,
        hiddenExceptions,
        prepareSubmission,
        handleConfirm,
        closeConfirmation,
        applySuggestedRange,
        clearFieldFeedback,
    } = useExtraAvailabilityEditor({
        schoolSlug,
        exceptions,
        schoolHours,
        createAction,
        previewAction,
    });
    const errorProps = (field: ExtraAvailabilityField) =>
        fieldError?.field === field
            ? {
                  'aria-invalid': true,
                  'aria-describedby': `${field}-error`,
              }
            : {};
    const errorLine = (field: ExtraAvailabilityField) => (
        <FieldErrorMessage
            id={`${field}-error`}
            message={
                fieldError?.field === field ? fieldError.message : undefined
            }
        />
    );

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle as="h4">Dodaj dodatkowy termin</CardTitle>
                    <CardDescription>
                        Wybierz dzień i godziny pracy poza standardowym
                        grafikiem instruktora. Jeśli część zakresu jest już w
                        grafiku, zapiszemy tylko realnie dodatkowy fragment.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        method="post"
                        ref={formRef}
                        className="space-y-4"
                        onSubmit={prepareSubmission}
                    >
                        <input
                            type="hidden"
                            name="schoolSlug"
                            value={schoolSlug}
                        />
                        <DateExceptionsHiddenFields
                            exceptions={hiddenExceptions}
                        />

                        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_10rem_10rem]">
                            <div className="space-y-2">
                                <Label htmlFor="extra-availability-date">
                                    Dzień
                                </Label>
                                <DatePicker
                                    id="extra-availability-date"
                                    aria-label="Dzień"
                                    mode="single"
                                    value={date}
                                    onValueChange={(nextDate) => {
                                        setDate(nextDate);
                                        clearFieldFeedback();
                                    }}
                                    placeholder="Wybierz dzień"
                                    required
                                    {...errorProps('extra-availability-date')}
                                />
                                {errorLine('extra-availability-date')}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="extra-availability-from">
                                    Od
                                </Label>
                                <TimeInput
                                    id="extra-availability-from"
                                    value={from}
                                    onChange={(event) => {
                                        setFrom(event.target.value);
                                        clearFieldFeedback();
                                    }}
                                    required
                                    {...errorProps('extra-availability-from')}
                                />
                                {errorLine('extra-availability-from')}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="extra-availability-to">
                                    Do
                                </Label>
                                <TimeInput
                                    id="extra-availability-to"
                                    value={to}
                                    onChange={(event) => {
                                        setTo(event.target.value);
                                        clearFieldFeedback();
                                    }}
                                    required
                                    {...errorProps('extra-availability-to')}
                                />
                                {errorLine('extra-availability-to')}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="extra-availability-note">
                                Opis
                            </Label>
                            <Textarea
                                id="extra-availability-note"
                                value={note}
                                onChange={(event) =>
                                    setNote(event.target.value)
                                }
                                placeholder="Np. sobotni dyżur, dodatkowy termin po południu"
                            />
                        </div>

                        {error && (
                            <p className="text-danger-text text-sm font-bold">
                                {error}
                            </p>
                        )}

                        <Button
                            type="submit"
                            className="w-full sm:w-auto"
                            icon={CalendarPlus}
                            loading={pending || previewPending}
                        >
                            Dodaj dodatkowy termin
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <PlannedDateExceptionsList
                title="Zaplanowane dodatkowe terminy"
                description="Jednorazowe godziny pracy poza standardowym grafikiem instruktora."
                emptyMessage="Brak zaplanowanych dodatkowych terminów pracy."
                exceptions={plannedExtraAvailability}
                badgeLabel="Dodatkowy termin"
                schoolSlug={schoolSlug}
                canManageLessons={canManageLessons}
                deleteAction={deleteAction}
                previewAction={previewAction}
                allDateExceptions={normalizedExceptions}
                summaryLabel={getExtraAvailabilitySummaryLabel}
                singleDeleteLabel="Usuń termin"
            />

            <ExtraAvailabilityVacationConflictDialog
                schoolSlug={schoolSlug}
                conflict={vacationConflict}
                onClose={() => setVacationConflict(null)}
            />
            <ExtraAvailabilityExistingTermConflictDialog
                conflict={existingTermConflict}
                onClose={() => setExistingTermConflict(null)}
            />
            <ExtraAvailabilityConfirmationDialog
                confirmation={confirmation}
                pending={pending}
                onApplySuggestedRange={applySuggestedRange}
                onClose={closeConfirmation}
                onConfirm={handleConfirm}
            />
        </div>
    );
};
