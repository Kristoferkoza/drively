import type { AvailabilityDateException } from '@/lib/availability';
import { formatIsoDate } from '@/lib/formatters/date';

export type AvailabilityDateExceptionPresetKind =
    | 'empty'
    | 'full-day-leave'
    | 'hourly-leave'
    | 'extra-availability';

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

export const createEmptyException = (): EditableAvailabilityDateException => ({
    date: '',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
});

export const createFullDayLeaveException =
    (): EditableAvailabilityDateException => ({
        date: '',
        from: '00:00',
        to: '23:59',
        isAvailable: false,
        note: 'Urlop',
    });

export const createHourlyLeaveException =
    (): EditableAvailabilityDateException => ({
        date: '',
        from: '08:00',
        to: '16:00',
        isAvailable: false,
        note: '',
    });

export const createExtraAvailabilityException =
    (): EditableAvailabilityDateException => ({
        date: '',
        from: '08:00',
        to: '16:00',
        isAvailable: true,
        note: '',
    });

export const createDateExceptionByPreset = (
    preset: AvailabilityDateExceptionPresetKind,
): EditableAvailabilityDateException => {
    switch (preset) {
        case 'full-day-leave':
            return createFullDayLeaveException();
        case 'hourly-leave':
            return createHourlyLeaveException();
        case 'extra-availability':
            return createExtraAvailabilityException();
        case 'empty':
        default:
            return createEmptyException();
    }
};
