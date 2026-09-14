import {
    formatDate,
    formatDateTime,
    formatIsoDate,
    formatMonthYear,
    formatTime,
} from '@/lib/formatters/date';
import { safeGet } from '@/utils/safe-get';

export type DateTimeFormat =
    'date' | 'time' | 'datetime' | 'monthYear' | 'custom';

const formatters = {
    date: formatDate,
    time: formatTime,
    datetime: formatDateTime,
    monthYear: formatMonthYear,
    custom: null,
} as const satisfies Record<DateTimeFormat, ((date: Date) => string) | null>;

const labelFormatters = {
    date: formatDate,
    datetime: formatDateTime,
    time: null,
    monthYear: formatMonthYear,
    custom: null,
} as const satisfies Record<DateTimeFormat, ((date: Date) => string) | null>;

interface DateTimeProps extends React.TimeHTMLAttributes<HTMLTimeElement> {
    date: Date;
    format?: DateTimeFormat;
    children?: React.ReactNode;
}

// Renders an accessible <time> element with locale-aware formatting. `format`
// is 'date', 'time', 'datetime' or 'custom'; with 'custom' the children are the
// rendered content.
export const DateTime = ({
    date,
    format = 'date',
    children,
    ...props
}: DateTimeProps) => {
    const getContent = () => {
        if (format === 'custom' && children) return children;

        const formatter = safeGet(formatters, format) ?? formatDate;
        const formattedDate = formatter(date);

        if (!children) return formattedDate;

        return (
            <span className="flex items-center gap-2">
                {formattedDate}
                {children}
            </span>
        );
    };

    const isDateOnly = format === 'date' || format === 'monthYear';
    const attrs = {
        dateTime: isDateOnly ? formatIsoDate(date) : date.toISOString(),
        'aria-label': safeGet(labelFormatters, format)?.(date),
    };

    return (
        <time {...attrs} {...props}>
            {getContent()}
        </time>
    );
};
