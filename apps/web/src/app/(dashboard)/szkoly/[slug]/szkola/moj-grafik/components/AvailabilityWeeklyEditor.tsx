'use client';

import { useState } from 'react';

import { ChevronDown, Copy, Plus, Save, Trash2 } from 'lucide-react';
import type { FieldPath, UseFormReturn } from 'react-hook-form';

import {
    CheckboxFormField,
    TimeRangeFormFields,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { cn } from '@/lib/cn';
import {
    WEEKDAYS,
    type DayAvailability,
    type DayOfWeek,
    type TimeRange,
    type WeeklyAvailability,
} from '@/lib/time';
import { formatDayAvailability, getDayLabel } from '@/lib/time/utils';
import type { FormState } from '@/types/formState';
import { safeGet } from '@/utils/safeGet';

import {
    availabilityWeeklyFormSchema,
    type AvailabilityWeeklyFormData,
    type AvailabilityWeeklyFormInput,
} from '../../../lib/availability-schemas';

type AvailabilityAction = (
    state: FormState,
    formData: FormData,
) => Promise<FormState>;

interface AvailabilityWeeklyEditorProps {
    schoolSlug: string;
    title: string;
    description: string;
    availability: WeeklyAvailability;
    action: AvailabilityAction;
}

type AvailabilityWeeklyForm = UseFormReturn<
    AvailabilityWeeklyFormInput,
    unknown,
    AvailabilityWeeklyFormData
>;

type EnabledFieldPath = `${DayOfWeek}.enabled`;
type RangesFieldPath = `${DayOfWeek}.ranges`;
type RangeInput = NonNullable<AvailabilityWeeklyFormInput[DayOfWeek]['ranges']>;

const DAY_FORM_PATHS = {
    MONDAY: { enabled: 'MONDAY.enabled', ranges: 'MONDAY.ranges' },
    TUESDAY: { enabled: 'TUESDAY.enabled', ranges: 'TUESDAY.ranges' },
    WEDNESDAY: { enabled: 'WEDNESDAY.enabled', ranges: 'WEDNESDAY.ranges' },
    THURSDAY: { enabled: 'THURSDAY.enabled', ranges: 'THURSDAY.ranges' },
    FRIDAY: { enabled: 'FRIDAY.enabled', ranges: 'FRIDAY.ranges' },
    SATURDAY: { enabled: 'SATURDAY.enabled', ranges: 'SATURDAY.ranges' },
    SUNDAY: { enabled: 'SUNDAY.enabled', ranges: 'SUNDAY.ranges' },
} satisfies Record<
    DayOfWeek,
    { enabled: EnabledFieldPath; ranges: RangesFieldPath }
>;

const DEFAULT_RANGE: TimeRange = {
    from: '08:00',
    to: '16:00',
};

// The shape most driving schools actually keep, offered as one click instead of
// ten identical range fields typed by hand.
const WORKDAY_RANGE: TimeRange = { from: '08:00', to: '20:00' };
const WORKDAYS: readonly DayOfWeek[] = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
];

const getFallbackRange = (ranges: readonly TimeRange[]): TimeRange => {
    const lastRange = ranges.at(-1);
    return lastRange ? { ...lastRange } : { ...DEFAULT_RANGE };
};

const getDayDefaultValues = (
    dayAvailability?: DayAvailability | null,
): AvailabilityWeeklyFormInput['MONDAY'] => {
    const ranges = dayAvailability?.ranges.length
        ? dayAvailability.ranges
        : [DEFAULT_RANGE];

    return {
        enabled: dayAvailability?.enabled ?? false,
        ranges: ranges.map((range) => ({ ...range })),
    };
};

const getDefaultValues = (
    schoolSlug: string,
    availability: WeeklyAvailability,
): AvailabilityWeeklyFormInput => ({
    schoolSlug,
    MONDAY: getDayDefaultValues(safeGet(availability, 'MONDAY')),
    TUESDAY: getDayDefaultValues(safeGet(availability, 'TUESDAY')),
    WEDNESDAY: getDayDefaultValues(safeGet(availability, 'WEDNESDAY')),
    THURSDAY: getDayDefaultValues(safeGet(availability, 'THURSDAY')),
    FRIDAY: getDayDefaultValues(safeGet(availability, 'FRIDAY')),
    SATURDAY: getDayDefaultValues(safeGet(availability, 'SATURDAY')),
    SUNDAY: getDayDefaultValues(safeGet(availability, 'SUNDAY')),
});

const getDayFormPaths = (day: DayOfWeek) => safeGet(DAY_FORM_PATHS, day);

// A half-typed range must not reach the summary line: "08:00 - " reads like a
// mistake the school made rather than one it is still making.
const toCompleteRanges = (ranges: RangeInput): TimeRange[] => {
    const complete: TimeRange[] = [];
    for (const range of ranges) {
        if (range?.from && range?.to) {
            complete.push({ from: range.from, to: range.to });
        }
    }
    return complete;
};

interface AvailabilityDayRowProps {
    day: DayOfWeek;
    form: AvailabilityWeeklyForm;
    isOpen: boolean;
    onToggleOpen: () => void;
}

/**
 * One day of the week, read as a line on an opening-hours sign.
 *
 * The editor used to print every time field of every day at once: seven days,
 * forty-three inputs and three and a half metres of scrolling to say "we are
 * open Monday to Friday". The owner called it unclear in the phase 7 audit
 * (note 21). Now each day is a row that states its own hours, and the fields
 * appear only for the day being changed.
 *
 * The fields stay mounted while collapsed (`hidden`, not unmounted) because the
 * action reads the submitted `FormData` straight from the DOM: an unmounted
 * input would silently drop that day from the save.
 */
const AvailabilityDayRow = ({
    day,
    form,
    isOpen,
    onToggleOpen,
}: AvailabilityDayRowProps) => {
    const paths = getDayFormPaths(day);
    if (!paths) return null;

    const enabled = form.watch(paths.enabled) === true;
    const ranges = form.watch(paths.ranges) ?? [];
    const dayError = safeGet(form.formState.errors, day)?.ranges?.message;
    const panelId = `dostepnosc-${day.toLowerCase()}`;

    const setRanges = (nextRanges: RangeInput) => {
        form.setValue(paths.ranges, nextRanges, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    };

    const addRange = () => setRanges([...ranges, getFallbackRange(ranges)]);
    const removeRange = (indexToRemove: number) =>
        setRanges(ranges.filter((_range, index) => index !== indexToRemove));

    const copyToOtherDays = () => {
        for (const otherDay of WEEKDAYS) {
            if (otherDay === day) continue;
            const otherPaths = getDayFormPaths(otherDay);
            if (!otherPaths) continue;

            form.setValue(otherPaths.enabled, enabled, { shouldDirty: true });
            form.setValue(
                otherPaths.ranges,
                ranges.map((range) => ({ ...range })),
                { shouldDirty: true, shouldValidate: true },
            );
        }
    };

    return (
        <div className="rounded-lg border">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
                <CheckboxFormField<
                    AvailabilityWeeklyFormInput,
                    EnabledFieldPath,
                    AvailabilityWeeklyFormData
                >
                    control={form.control}
                    name={paths.enabled}
                    label={getDayLabel(day)}
                    className="w-36"
                    labelClassName="cursor-pointer capitalize"
                />

                <p className="text-muted-foreground min-w-0 flex-1 text-sm tabular-nums">
                    {formatDayAvailability({
                        enabled,
                        ranges: toCompleteRanges(ranges),
                    })}
                </p>

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onToggleOpen}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                >
                    {isOpen ? 'Zwiń' : 'Zmień godziny'}
                    <ChevronDown
                        className={cn(
                            'size-4 transition-transform',
                            isOpen && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </Button>
            </div>

            <div
                id={panelId}
                className={cn('space-y-3 border-t p-3', !isOpen && 'hidden')}
            >
                {ranges.map((_range, index) => {
                    const rangePrefix = `${paths.ranges}.${index}`;
                    const fromName =
                        `${rangePrefix}.from` as FieldPath<AvailabilityWeeklyFormInput>;
                    const toName =
                        `${rangePrefix}.to` as FieldPath<AvailabilityWeeklyFormInput>;

                    return (
                        <div
                            key={rangePrefix}
                            className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
                        >
                            <TimeRangeFormFields<
                                AvailabilityWeeklyFormInput,
                                AvailabilityWeeklyFormData
                            >
                                control={form.control}
                                fromName={fromName}
                                toName={toName}
                                fromLabel={
                                    ranges.length > 1
                                        ? `Zakres ${index + 1} od`
                                        : 'Od'
                                }
                                toLabel="Do"
                            />

                            <Button
                                type="button"
                                variant="outline"
                                size="circle"
                                className="justify-self-start sm:mb-0 sm:justify-self-auto"
                                onClick={() => removeRange(index)}
                                disabled={ranges.length <= 1}
                                aria-label={`Usuń zakres godzin, ${getDayLabel(day)}`}
                            >
                                <Trash2
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Button>
                        </div>
                    );
                })}

                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={addRange}
                    >
                        Dodaj przerwę w ciągu dnia
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={Copy}
                        onClick={copyToOtherDays}
                    >
                        Skopiuj do pozostałych dni
                    </Button>
                </div>

                {!enabled && (
                    <p className="text-muted-foreground text-sm">
                        Ten dzień jest zamknięty. Zaznacz go, aby godziny
                        zaczęły obowiązywać.
                    </p>
                )}
            </div>

            {dayError && (
                <p className="text-danger-text px-3 pb-3 text-sm">
                    {String(dayError)}
                </p>
            )}
        </div>
    );
};

export const AvailabilityWeeklyEditor = ({
    schoolSlug,
    title,
    description,
    availability,
    action,
}: AvailabilityWeeklyEditorProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: availabilityWeeklyFormSchema,
            defaultFormValues: getDefaultValues(schoolSlug, availability),
        });
    const [openDay, setOpenDay] = useState<DayOfWeek | null>(null);

    useFormStateToast(state);

    const applyPreset = (days: readonly DayOfWeek[], range: TimeRange) => {
        for (const day of WEEKDAYS) {
            const paths = getDayFormPaths(day);
            if (!paths) continue;

            const isOpenDay = days.includes(day);
            form.setValue(paths.enabled, isOpenDay, { shouldDirty: true });
            if (isOpenDay) {
                form.setValue(paths.ranges, [{ ...range }], {
                    shouldDirty: true,
                    shouldValidate: true,
                });
            }
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <p className="text-muted-foreground text-sm">{description}</p>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <input type="hidden" {...form.register('schoolSlug')} />

                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-muted-foreground text-sm">
                                Zacznij od gotowego układu:
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    applyPreset(WORKDAYS, WORKDAY_RANGE)
                                }
                            >
                                Pn–Pt 8:00–20:00
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    applyPreset(WEEKDAYS, WORKDAY_RANGE)
                                }
                            >
                                Cały tydzień 8:00–20:00
                            </Button>
                        </div>

                        <div className="space-y-2">
                            {WEEKDAYS.map((day) => (
                                <AvailabilityDayRow
                                    key={day}
                                    day={day}
                                    form={form}
                                    isOpen={openDay === day}
                                    onToggleOpen={() =>
                                        setOpenDay(openDay === day ? null : day)
                                    }
                                />
                            ))}
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={pending}>
                                {pending ? (
                                    <Spinner />
                                ) : (
                                    <Save
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                Zapisz godziny
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
