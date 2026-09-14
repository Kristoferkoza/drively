'use client';

import { useMemo } from 'react';

import { Info, PlusCircle } from 'lucide-react';

import {
    DatePickerFormField,
    InputFormField,
    SearchableSelectFormField,
    SingleSelectFormField,
    TimeRangeFormFields,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { cn } from '@/lib/cn';
import { isTimeHHmm, timeToMinutes } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralize-pl';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/schemas/calendar';
import { createBookableSlotsAction } from '../lib/actions';
import { bookableSlotsFormSchema } from '../lib/schemas';
import {
    getBookableSlotAvailabilityStatus,
    type BookableSlotAvailabilityStatusKind,
} from './bookable-slot-availability';
import {
    bookableSlotDurationOptions,
    getDefaultBookableSlotDuration,
} from './bookable-slot-duration';
import { getCalendarInstructorName } from './calendar-instructor-context';

const availabilityStatusStyles: Record<
    BookableSlotAvailabilityStatusKind,
    string
> = {
    success: 'border-green-600/25 bg-green-600/10 text-success-text',
    warning: 'border-yellow-500/30 bg-yellow-500/12 text-warning-text',
    destructive: 'border-red-600/25 bg-red-600/10 text-danger-text',
    muted: 'border-border bg-muted/40 text-muted-foreground',
};

const getBookableSlotSummary = (
    startTime: string,
    endTime: string,
    durationMinutes: string,
) => {
    const isValidRangeInput = isTimeHHmm(startTime) && isTimeHHmm(endTime);
    const duration = Number(durationMinutes);

    if (!isValidRangeInput || !duration) {
        return 'Wybierz poprawny zakres godzin.';
    }

    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);

    if (end <= start) {
        return 'Wybierz poprawny zakres godzin.';
    }

    const total = end - start;

    if (total < duration) {
        return 'Zakres jest krótszy niż wybrana długość slotu.';
    }

    if (total % duration !== 0) {
        return 'Zakres zostawi pustą przerwę. Zmień koniec albo długość slotu.';
    }

    const count = total / duration;
    if (count === 1) return 'Zostanie dodany 1 slot rezerwacyjny.';

    return `Zostaną dodane ${formatCountPl(count, {
        one: 'slot rezerwacyjny',
        few: 'sloty rezerwacyjne',
        many: 'slotów rezerwacyjnych',
    })}.`;
};

interface BookableSlotsFormProps {
    onSuccess?: () => void;
    schoolSlug: string;
    selectedDate: string;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents?: readonly SchoolCalendarEvent[];
    calendarInstructorUuid?: string;
    defaultStartTime?: string;
    defaultEndTime?: string;
}

/** State and server action in one component, so slot validation cannot drift across entry points. */
export const BookableSlotsForm = ({
    schoolSlug,
    selectedDate,
    selectedInstructorUuid,
    instructors,
    calendarEvents = [],
    calendarInstructorUuid,
    defaultStartTime = '08:00',
    defaultEndTime = '10:00',
    onSuccess,
}: BookableSlotsFormProps) => {
    const defaultInstructorUuid =
        selectedInstructorUuid ??
        instructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
        instructors[0]?.uuid ??
        '';
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createBookableSlotsAction,
            schema: bookableSlotsFormSchema,
            defaultFormValues: {
                schoolSlug,
                instructorUuid: defaultInstructorUuid,
                date: selectedDate,
                startTime: defaultStartTime,
                endTime: defaultEndTime,
                durationMinutes: getDefaultBookableSlotDuration(
                    defaultStartTime,
                    defaultEndTime,
                ),
                note: '',
            },
        });

    useFormStateToast(state, { onSuccess });

    const { date, instructorUuid, startTime, endTime, durationMinutes } =
        form.watch();

    const instructorOptions = useMemo(
        () =>
            instructors.map((instructor) => ({
                value: instructor.uuid,
                label: instructor.isCurrentUser
                    ? `${instructor.name} · mój grafik`
                    : instructor.name,
            })),
        [instructors],
    );
    const lockedInstructorName = getCalendarInstructorName(
        instructors,
        selectedInstructorUuid,
    );
    const isInstructorLocked = Boolean(
        selectedInstructorUuid && lockedInstructorName,
    );
    const selectedInstructorName =
        lockedInstructorName ||
        getCalendarInstructorName(instructors, instructorUuid) ||
        'Wybrany instruktor';
    const slotSummary = getBookableSlotSummary(
        startTime,
        endTime,
        durationMinutes,
    );
    const availabilityStatus = getBookableSlotAvailabilityStatus({
        calendarEvents,
        calendarInstructorUuid,
        selectedInstructorUuid: instructorUuid,
        date,
        startTime,
        endTime,
    });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="grid gap-4"
                noValidate
            >
                <DatePickerFormField
                    control={form.control}
                    name="date"
                    label="Dzień"
                    placeholder="Wybierz dzień"
                    triggerClassName="w-full"
                />

                {isInstructorLocked ? (
                    <div className="bg-muted/40 rounded-lg border px-4 py-3 text-sm">
                        <div className="flex items-start gap-3">
                            <Info
                                className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <div className="min-w-0 space-y-1">
                                <p className="font-bold">Instruktor</p>
                                <p className="truncate">
                                    {selectedInstructorName}
                                </p>
                                <p className="text-muted-foreground">
                                    Slot zostanie dodany do grafiku instruktora
                                    aktualnie wybranego w kalendarzu. Zmień
                                    filtr nad kalendarzem, żeby pracować na
                                    innym instruktorze.
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <SearchableSelectFormField
                        control={form.control}
                        name="instructorUuid"
                        label="Instruktor"
                        options={instructorOptions}
                        searchPlaceholder="Szukaj instruktora"
                        emptyText="Nie znaleźliśmy takiego instruktora."
                        showClearOption={false}
                        containerClassName="min-w-0"
                        triggerClassName="min-w-0 overflow-hidden"
                    />
                )}

                <TimeRangeFormFields
                    control={form.control}
                    fromName="startTime"
                    toName="endTime"
                    className="grid-cols-1"
                />

                <SingleSelectFormField
                    control={form.control}
                    name="durationMinutes"
                    label="Długość"
                    options={bookableSlotDurationOptions}
                    showClearOption={false}
                />

                <div
                    className={cn(
                        'rounded-md border px-4 py-3 text-sm',
                        availabilityStatusStyles[availabilityStatus.kind],
                    )}
                >
                    <p className="font-bold">{availabilityStatus.title}</p>
                    <p>{availabilityStatus.description}</p>
                </div>

                <InputFormField
                    control={form.control}
                    name="note"
                    label="Notatka"
                    placeholder="np. poranny blok"
                />

                <div className="space-y-2">
                    <p className="text-muted-foreground text-sm">
                        {slotSummary}
                    </p>
                    <Button
                        type="submit"
                        icon={PlusCircle}
                        disabled={pending || !instructorUuid}
                        className="w-full sm:w-auto"
                    >
                        Dodaj slot
                    </Button>
                </div>
            </form>
        </Form>
    );
};
