import { formatDate } from '@/lib/formatters/date';
import { formatCountPl, formatDaysPl } from '@/utils/pluralize-pl';

import { type PlannedDateExceptionSummary } from './date-exception-planning';

/** "2 dni kalendarzowe", "5 dni kalendarzowych" - the adjective inflects too. */
export const formatCalendarDays = (daysCount: number): string =>
    formatCountPl(daysCount, {
        one: 'dzień kalendarzowy',
        few: 'dni kalendarzowe',
        many: 'dni kalendarzowych',
    });

export const getExceptionDateLabel = (
    exception: PlannedDateExceptionSummary,
) => {
    if (!exception.dateTo || exception.dateTo === exception.date) {
        return formatDate(exception.date, { long: true });
    }

    return `${formatDate(exception.date, { long: true })} - ${formatDate(
        exception.dateTo,
        { long: true },
    )}`;
};

export const getExceptionTimeLabel = (
    exception: PlannedDateExceptionSummary,
) => {
    if (exception.from === '00:00' && exception.to === '23:59') {
        return 'Cały dzień';
    }

    return `${exception.from} - ${exception.to}`;
};

export const getDefaultSummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, { one: 'wpis', few: 'wpisy', many: 'wpisów' });

export const getDeleteLabel = ({
    exception,
    singleDeleteLabel,
    rangeDeleteLabel,
}: {
    exception: PlannedDateExceptionSummary;
    singleDeleteLabel?: string;
    rangeDeleteLabel?: (daysCount: number) => string;
}) => {
    if (exception.daysCount > 1) {
        return rangeDeleteLabel
            ? rangeDeleteLabel(exception.daysCount)
            : `Usuń ${formatDaysPl(exception.daysCount)}`;
    }

    return singleDeleteLabel ?? 'Usuń wpis';
};

export const getExceptionKey = (
    exception: PlannedDateExceptionSummary,
    index: number,
) =>
    exception.uuids.join('|') ||
    `${exception.date}-${exception.dateTo ?? ''}-${exception.from}-${exception.to}-${index}`;

export const buildDeleteFormData = (
    schoolSlug: string,
    exceptionUuids: string[],
): FormData => {
    const formData = new FormData();
    formData.set('schoolSlug', schoolSlug);
    exceptionUuids.forEach((uuid) => formData.append('exceptionUuids', uuid));

    return formData;
};
