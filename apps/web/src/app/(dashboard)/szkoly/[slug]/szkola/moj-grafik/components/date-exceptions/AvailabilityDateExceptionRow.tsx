import { Clock3, Trash2 } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';

import {
    BoolSelectFormField,
    DatePickerFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
import { Button } from '@/components/ui/button';

import type { AvailabilityDateExceptionsFormInput } from '../../../../lib/availability-schemas';

export interface AvailabilityDateExceptionRowLabels {
    date: string;
    from: string;
    to: string;
    type: string;
    unavailable: string;
    available: string;
    note: string;
    notePlaceholder: string;
    removeAriaLabel: string;
    fullDayShortcut?: string;
}

interface AvailabilityDateExceptionRowProps {
    form: UseFormReturn<AvailabilityDateExceptionsFormInput>;
    index: number;
    labels: AvailabilityDateExceptionRowLabels;
    onRemove: (index: number) => void;
}

export const AvailabilityDateExceptionRow = ({
    form,
    index,
    labels,
    onRemove,
}: AvailabilityDateExceptionRowProps) => {
    const setFullDayLeave = () => {
        form.setValue(`exceptions.${index}.from`, '00:00', {
            shouldDirty: true,
            shouldValidate: true,
        });
        form.setValue(`exceptions.${index}.to`, '23:59', {
            shouldDirty: true,
            shouldValidate: true,
        });
        form.setValue(`exceptions.${index}.isAvailable`, false, {
            shouldDirty: true,
            shouldValidate: true,
        });
    };

    return (
        <div className="space-y-3 rounded-xl border p-3">
            <input
                type="hidden"
                {...form.register(`exceptions.${index}.uuid`)}
            />

            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem_9rem_minmax(10rem,12rem)_auto] md:items-end">
                <DatePickerFormField
                    control={form.control}
                    name={`exceptions.${index}.date`}
                    label={labels.date}
                    placeholder="Wybierz datę"
                    required
                />

                <InputFormField
                    control={form.control}
                    name={`exceptions.${index}.from`}
                    label={labels.from}
                    inputComponent={TimeInput}
                    required
                />

                <InputFormField
                    control={form.control}
                    name={`exceptions.${index}.to`}
                    label={labels.to}
                    inputComponent={TimeInput}
                    required
                />

                <BoolSelectFormField
                    control={form.control}
                    name={`exceptions.${index}.isAvailable`}
                    label={labels.type}
                    optionLabels={{
                        false: labels.unavailable,
                        true: labels.available,
                    }}
                    showClearOption={false}
                />

                <Button
                    type="button"
                    variant="outline"
                    size="circle"
                    className="justify-self-start md:mb-0 md:justify-self-auto"
                    onClick={() => onRemove(index)}
                    aria-label={labels.removeAriaLabel}
                >
                    <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                </Button>
            </div>

            {labels.fullDayShortcut && (
                <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-start sm:w-auto"
                    onClick={setFullDayLeave}
                >
                    <Clock3 className="size-4" aria-hidden="true" />
                    {labels.fullDayShortcut}
                </Button>
            )}

            <TextareaFormField
                control={form.control}
                name={`exceptions.${index}.note`}
                label={labels.note}
                placeholder={labels.notePlaceholder}
            />
        </div>
    );
};
