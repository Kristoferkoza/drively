import { CalendarIcon } from 'lucide-react';

import { PopoverTrigger } from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { datePickerTriggerClassName } from './styles';

interface DatePickerTriggerProps {
    id?: string;
    disabled?: boolean;
    placeholder: string;
    label: string | null;
    className?: string;
    ariaLabel?: string;
    ariaDescribedBy?: string;
    ariaInvalid?: boolean | 'false' | 'true';
    onBlur?: () => void;
}

export const DatePickerTrigger = ({
    id,
    disabled,
    placeholder,
    label,
    className,
    ariaLabel,
    ariaDescribedBy,
    ariaInvalid,
    onBlur,
}: DatePickerTriggerProps) => (
    <PopoverTrigger asChild>
        <button
            id={id}
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            data-invalid={ariaInvalid === true || ariaInvalid === 'true'}
            onBlur={onBlur}
            className={cn(datePickerTriggerClassName, className)}
        >
            <span
                className={cn(
                    'truncate',
                    label ? 'text-foreground' : 'text-muted-foreground',
                )}
            >
                {label ?? placeholder}
            </span>
            <CalendarIcon
                className="text-muted-foreground size-5 shrink-0"
                aria-hidden="true"
            />
        </button>
    </PopoverTrigger>
);
