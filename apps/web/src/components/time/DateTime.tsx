import {
    formatDate,
    formatDateTime,
    formatIsoDate,
    formatMonthYear,
    formatTime,
} from '@/lib/formatters/date';
import { safeGet } from '@/utils/safe-get';

export type DateTimeFormat = 'date' | 'time' | 'datetime' | 'monthYear';

const formatters = {
    date: formatDate,
    time: formatTime,
    datetime: formatDateTime,
    monthYear: formatMonthYear,
} as const satisfies Record<DateTimeFormat, (date: Date) => string>;

interface DateTimeProps extends Omit<
    React.TimeHTMLAttributes<HTMLTimeElement>,
    'children'
> {
    date: Date;
    format?: DateTimeFormat;
}

export const DateTime = ({
    date,
    format = 'date',
    ...props
}: DateTimeProps) => {
    const formatted = (safeGet(formatters, format) ?? formatDate)(date);
    const isDateOnly = format === 'date' || format === 'monthYear';

    return (
        <time
            dateTime={isDateOnly ? formatIsoDate(date) : date.toISOString()}
            aria-label={format === 'time' ? undefined : formatted}
            {...props}
        >
            {formatted}
        </time>
    );
};
