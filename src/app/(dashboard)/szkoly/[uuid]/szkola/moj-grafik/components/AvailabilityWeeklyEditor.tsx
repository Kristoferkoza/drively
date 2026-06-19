'use client';

import { Plus, Save, Trash2 } from 'lucide-react';
import type { FieldPath, UseFormReturn } from 'react-hook-form';

import { CheckboxFormField, TimeRangeFormFields } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    WEEKDAYS,
    type DayAvailability,
    type DayOfWeek,
    type TimeRange,
    type WeeklyAvailability,
} from '@/lib/time';
import { getDayLabel } from '@/lib/time/utils';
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
    schoolUuid: string;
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
    schoolUuid: string,
    availability: WeeklyAvailability,
): AvailabilityWeeklyFormInput => ({
    schoolUuid,
    MONDAY: getDayDefaultValues(safeGet(availability, 'MONDAY')),
    TUESDAY: getDayDefaultValues(safeGet(availability, 'TUESDAY')),
    WEDNESDAY: getDayDefaultValues(safeGet(availability, 'WEDNESDAY')),
    THURSDAY: getDayDefaultValues(safeGet(availability, 'THURSDAY')),
    FRIDAY: getDayDefaultValues(safeGet(availability, 'FRIDAY')),
    SATURDAY: getDayDefaultValues(safeGet(availability, 'SATURDAY')),
    SUNDAY: getDayDefaultValues(safeGet(availability, 'SUNDAY')),
});

const getDayFormPaths = (day: DayOfWeek) => safeGet(DAY_FORM_PATHS, day);

interface AvailabilityDaySlotsEditorProps {
    day: DayOfWeek;
    form: AvailabilityWeeklyForm;
}

const AvailabilityDaySlotsEditor = ({
    day,
    form,
}: AvailabilityDaySlotsEditorProps) => {
    const paths = getDayFormPaths(day);
    if (!paths) return null;

    const enabled = form.watch(paths.enabled) === true;
    const ranges = (form.watch(paths.ranges) ?? []) as RangeInput;
    const dayError = safeGet(form.formState.errors, day)?.ranges?.message;

    const setRanges = (nextRanges: RangeInput) => {
        form.setValue(paths.ranges, nextRanges, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    };

    const addRange = () => setRanges([...ranges, getFallbackRange(ranges)]);
    const removeRange = (indexToRemove: number) =>
        setRanges(
            ranges.filter((_range, index) => index !== indexToRemove),
        );

    return (
        <div className="space-y-3 rounded-xl border p-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <CheckboxFormField<
                    AvailabilityWeeklyFormInput,
                    EnabledFieldPath,
                    AvailabilityWeeklyFormData
                >
                    control={form.control}
                    name={paths.enabled}
                    label={getDayLabel(day)}
                    className="border-0 p-0"
                    labelClassName="cursor-pointer capitalize"
                />

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={addRange}
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Dodaj slot
                </Button>
            </div>

            {enabled ? (
                <div className="space-y-3">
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
                                    fromLabel={`Slot ${index + 1} od`}
                                    toLabel="Do"
                                />

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="circle"
                                    className="justify-self-start sm:mb-0 sm:justify-self-auto"
                                    onClick={() => removeRange(index)}
                                    disabled={ranges.length <= 1}
                                    aria-label="Usuń slot dostępności"
                                >
                                    <Trash2
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </div>
                        );
                    })}

                    {ranges.length === 0 && (
                        <div className="text-muted-foreground rounded-lg border border-dashed p-3 text-sm">
                            Dodaj przynajmniej jeden slot albo odznacz dzień jako
                            niedostępny.
                        </div>
                    )}
                </div>
            ) : (
                <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-sm">
                    Ten dzień jest niedostępny. Zaznacz dzień, aby aktywować
                    zapisane sloty albo dodać nowe.
                </p>
            )}

            {dayError && (
                <p className="text-destructive text-sm">{String(dayError)}</p>
            )}
        </div>
    );
};

export const AvailabilityWeeklyEditor = ({
    schoolUuid,
    title,
    description,
    availability,
    action,
}: AvailabilityWeeklyEditorProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: availabilityWeeklyFormSchema,
            defaultFormValues: getDefaultValues(schoolUuid, availability),
        });

    useFormStateToast(state);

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
                        <input type="hidden" {...form.register('schoolUuid')} />

                        <div className="space-y-3">
                            {WEEKDAYS.map((day) => (
                                <AvailabilityDaySlotsEditor
                                    key={day}
                                    day={day}
                                    form={form}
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
                                Zapisz dostępność
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
