import { ChevronDown, Clock3, Trash2 } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';

import {
    BoolSelectFormField,
    DatePickerFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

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
    isOpen: boolean;
    onToggleOpen: () => void;
}

// "5 sierpnia 2026" reads like a date; "2026-08-05" reads like a database.
const formatExceptionDate = (value?: string) => {
    if (!value) return 'Wybierz datę';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;

    return parsed.toLocaleDateString('pl-PL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};

export const AvailabilityDateExceptionRow = ({
    form,
    index,
    labels,
    onRemove,
    isOpen,
    onToggleOpen,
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

    const date = form.watch(`exceptions.${index}.date`);
    const from = String(form.watch(`exceptions.${index}.from`) ?? '');
    const to = String(form.watch(`exceptions.${index}.to`) ?? '');
    const isAvailable = form.watch(`exceptions.${index}.isAvailable`) === true;
    const panelId = `wyjatek-${index}`;

    return (
        <div className="rounded-md border">
            <input
                type="hidden"
                {...form.register(`exceptions.${index}.uuid`)}
            />

            {/* The closed row states the exception in one line, the way it would
                be said out loud. Five labelled fields per entry turned a list of
                three closures into a page of forms (owner's note 6). */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
                <span className="text-sm font-bold">
                    {formatExceptionDate(date)}
                </span>
                <span className="text-muted-foreground min-w-0 flex-1 text-sm tabular-nums">
                    {isAvailable ? labels.available : labels.unavailable}
                    {from && to ? ` · ${from} - ${to}` : ''}
                </span>

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onToggleOpen}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                >
                    {isOpen ? 'Zwiń' : 'Zmień'}
                    <ChevronDown
                        className={cn(
                            'size-4 transition-transform',
                            isOpen && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    size="circle"
                    onClick={() => onRemove(index)}
                    aria-label={labels.removeAriaLabel}
                >
                    <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                </Button>
            </div>

            {/* Hidden, never unmounted: the action reads the submitted FormData
                straight from the DOM, so an unmounted field would silently drop
                that exception from the save. */}
            <div
                id={panelId}
                className={cn('space-y-3 border-t p-3', !isOpen && 'hidden')}
            >
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem_9rem_minmax(10rem,12rem)] md:items-end">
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
                    rows={2}
                />
            </div>
        </div>
    );
};
