'use client';

import { useEffect } from 'react';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import {
    CheckboxFormField,
    TimeRangeFormFields,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    WEEKDAYS,
    type DayAvailability,
    type WeeklyAvailability,
} from '@/lib/time';
import { getDayLabel } from '@/lib/time/utils';
import type { FormState } from '@/types/formState';
import { safeGet } from '@/utils/safeGet';

import {
    availabilityWeeklyFormSchema,
    type AvailabilityWeeklyFormInput,
} from '../../lib/availability-schemas';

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

const getDayDefaultValues = (
    dayAvailability?: DayAvailability | null,
): AvailabilityWeeklyFormInput['MONDAY'] => {
    const firstRange = dayAvailability?.ranges[0];

    return {
        enabled: dayAvailability?.enabled ?? false,
        from: firstRange?.from ?? '08:00',
        to: firstRange?.to ?? '16:00',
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

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
        } else {
            toast.error(state.message);
        }
    }, [state.message, state.success]);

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
                            {WEEKDAYS.map((day) => {
                                const enabledName = `${day}.enabled` as const;
                                const fromName = `${day}.from` as const;
                                const toName = `${day}.to` as const;

                                return (
                                    <div
                                        key={day}
                                        className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_18rem] sm:items-start"
                                    >
                                        <CheckboxFormField
                                            control={form.control}
                                            name={enabledName}
                                            label={getDayLabel(day)}
                                            className="border-0 p-0 sm:pt-8"
                                            labelClassName="cursor-pointer capitalize"
                                        />
                                        <TimeRangeFormFields
                                            control={form.control}
                                            fromName={fromName}
                                            toName={toName}
                                        />
                                    </div>
                                );
                            })}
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
