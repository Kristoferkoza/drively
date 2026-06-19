import { Trash2 } from 'lucide-react';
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

interface AvailabilityDateExceptionRowProps {
    form: UseFormReturn<AvailabilityDateExceptionsFormInput>;
    index: number;
    onRemove: (index: number) => void;
}

export const AvailabilityDateExceptionRow = ({
    form,
    index,
    onRemove,
}: AvailabilityDateExceptionRowProps) => (
    <div className="space-y-3 rounded-xl border p-3">
        <input type="hidden" {...form.register(`exceptions.${index}.uuid`)} />

        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem_9rem_10rem_auto] md:items-end">
            <DatePickerFormField
                control={form.control}
                name={`exceptions.${index}.date`}
                label="Data"
                placeholder="Wybierz datę"
                required
            />

            <InputFormField
                control={form.control}
                name={`exceptions.${index}.from`}
                label="Od"
                inputComponent={TimeInput}
                required
            />

            <InputFormField
                control={form.control}
                name={`exceptions.${index}.to`}
                label="Do"
                inputComponent={TimeInput}
                required
            />

            <BoolSelectFormField
                control={form.control}
                name={`exceptions.${index}.isAvailable`}
                label="Typ"
                optionLabels={{
                    false: 'Niedostępność',
                    true: 'Dodatkowa dostępność',
                }}
                showClearOption={false}
            />

            <Button
                type="button"
                variant="outline"
                size="circle"
                className="justify-self-start md:mb-0 md:justify-self-auto"
                onClick={() => onRemove(index)}
                aria-label="Usuń wyjątek dostępności"
            >
                <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            </Button>
        </div>

        <TextareaFormField
            control={form.control}
            name={`exceptions.${index}.note`}
            label="Notatka"
            placeholder="Np. urlop instruktora, zamknięcie szkoły, dodatkowy dyżur"
        />
    </div>
);
