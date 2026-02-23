import {
    formatDate,
    formatDateTime,
    formatIsoDate,
    formatTime,
} from '@/utils/date';
import { safeGet } from '@/utils/safeGet';

export type DateTimeFormat = 'date' | 'time' | 'datetime' | 'custom';

const formatters = {
    date: formatDate,
    time: formatTime,
    datetime: formatDateTime,
    custom: null,
} as const satisfies Record<DateTimeFormat, ((date: Date) => string) | null>;

const labelFormatters = {
    date: formatDate,
    datetime: formatDateTime,
    time: null,
    custom: null,
} as const satisfies Record<DateTimeFormat, ((date: Date) => string) | null>;

interface DateTimeProps extends React.TimeHTMLAttributes<HTMLTimeElement> {
    date: Date;
    format?: DateTimeFormat;
    alignChildren?: 'start' | 'end';
    children?: React.ReactNode;
}

/**
 * Renders an accessible <time> element with locale-aware formatting.
 *
 * @param date - Date object
 * @param format - Output format: `'date'` (default), `'time'`, `'datetime'` or `'custom'`
 * @param alignChildren - Position of `children` relative to formatted date: `'end'` (default) or `'start'`
 * @param children - Additional content, or custom content when `format="custom"`
 *
 * @example
 * <DateTime date={startDate} />
 * <DateTime date={endDate} format="time" />
 * <DateTime date={meetingDate} format="datetime" />
 *
 * @example
 * <DateTime date={startDate} format="custom">
 *     {formatWeekDay(startDate)}
 * </DateTime>
 */
export const DateTime = ({
    date,
    format = 'date',
    alignChildren = 'end',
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
                {alignChildren === 'start' && children}
                {formattedDate}
                {alignChildren === 'end' && children}
            </span>
        );
    };

    const dateOnly = format === 'date';
    const attrs = {
        dateTime: dateOnly ? formatIsoDate(date) : date.toISOString(),
        'aria-label': safeGet(labelFormatters, format)?.(date, { long: true }),
    };

    return (
        <time {...attrs} {...props}>
            {getContent()}
        </time>
    );
};
