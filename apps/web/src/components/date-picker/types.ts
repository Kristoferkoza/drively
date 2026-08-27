export interface DateRangeValue {
    from?: string;
    to?: string;
}

type PopoverAlign = 'center' | 'end' | 'start';

interface DatePickerBaseProps {
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    placeholder?: string;
    className?: string;
    triggerClassName?: string;
    popoverClassName?: string;
    align?: PopoverAlign;
    'aria-label'?: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean | 'false' | 'true';
    onBlur?: () => void;
    /** Block every day before today in the calendar (QA-WEB-010). */
    disablePastDates?: boolean;
    /** Block every day after today in the calendar (QA-WEB-010): the mirror
     * of `disablePastDates`, for a field that records something that already
     * happened instead of something being planned. */
    disableFutureDates?: boolean;
}

export interface SingleDatePickerProps extends DatePickerBaseProps {
    mode?: 'single';
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
}

export interface RangeDatePickerProps extends DatePickerBaseProps {
    mode: 'range';
    value?: DateRangeValue;
    defaultValue?: DateRangeValue;
    onValueChange?: (value: DateRangeValue) => void;
    names?: {
        from?: string;
        to?: string;
    };
}

export type DatePickerProps = SingleDatePickerProps | RangeDatePickerProps;
