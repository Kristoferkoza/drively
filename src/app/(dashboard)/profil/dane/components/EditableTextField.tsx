'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

type EditableTextFieldProps = {
    id: string;
    label: string;

    isEditing: boolean;

    value: string;
    onValueChange: (next: string) => void;

    /** Value shown in read mode (defaults to `value`). */
    displayValue?: string;

    /** Text shown when value is empty. */
    emptyValueText?: string;

    /** Optional help/description text rendered under the field. */
    helpText?: string;
    helpId?: string;

    /** Input attributes */
    autoComplete?: string;
    inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
    type?: React.HTMLInputTypeAttribute;
    placeholder?: string;

    /** Styling hooks */
    wrapperClassName?: string;
    inputClassName?: string;
    displayClassName?: string;
};

export const EditableTextField = ({
    id,
    label,
    isEditing,
    value,
    onValueChange,
    displayValue,
    emptyValueText = '—',
    helpText,
    helpId,
    autoComplete,
    inputMode,
    type = 'text',
    placeholder,
    wrapperClassName,
    inputClassName,
    displayClassName,
}: EditableTextFieldProps) => {
    // If help text exists, connect it to input/display for better a11y.
    const describedBy = helpText ? (helpId ?? `${id}-help`) : undefined;

    const shownValue = (displayValue ?? value) || '';

    return (
        <div className={cn('space-y-2', wrapperClassName)}>
            <Label htmlFor={id}>{label}</Label>

            {isEditing ? (
                <Input
                    id={id}
                    type={type}
                    value={value}
                    onChange={(e) => onValueChange(e.target.value)}
                    autoComplete={autoComplete}
                    inputMode={inputMode}
                    placeholder={placeholder}
                    aria-describedby={describedBy}
                    className={inputClassName}
                />
            ) : (
                <div
                    aria-describedby={describedBy}
                    className={cn(
                        'bg-muted text-foreground rounded-lg px-3 py-2 text-sm',
                        displayClassName,
                    )}
                >
                    {shownValue ? shownValue : emptyValueText}
                </div>
            )}

            {helpText ? (
                <p id={describedBy} className="text-muted-foreground text-xs">
                    {helpText}
                </p>
            ) : null}
        </div>
    );
};
