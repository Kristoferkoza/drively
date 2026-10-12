import type { AvailabilityDateException } from '@/lib/availability';
import { formatIsoDate } from '@/lib/formatters/date';

export interface EditableAvailabilityDateException {
    uuid?: string;
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

export const sortDateExceptions = (
    rows: EditableAvailabilityDateException[],
): EditableAvailabilityDateException[] =>
    [...rows].sort((first, second) => {
        if (first.date === second.date) {
            return first.from.localeCompare(second.from);
        }

        return first.date.localeCompare(second.date);
    });

export const normalizeDateException = (
    exception: AvailabilityDateException,
): EditableAvailabilityDateException => ({
    ...exception,
    date: formatIsoDate(exception.date),
});

// A closure starts as the whole day, so no hour of a closed day stays bookable.
export const createEmptyException = (): EditableAvailabilityDateException => ({
    date: '',
    from: '00:00',
    to: '23:59',
    isAvailable: false,
    note: '',
});
