import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import type { Labels } from 'react-day-picker';

/**
 * react-day-picker writes its screen-reader labels in English, and `locale`
 * does not reach them: they are literal strings in the library, not formatted
 * dates. A blind person on a Polish calendar heard "Go to the Next Month".
 *
 * Only the labels a call site can reach are translated. Week numbers and the
 * month and year dropdowns are not switched on anywhere in this app, and
 * whoever switches one on will hear the English immediately.
 */
const longDate = (date: Date): string => format(date, 'PPPP', { locale: pl });

export const polishCalendarLabels: Partial<Labels> = {
    labelNext: () => 'Następny miesiąc',
    labelPrevious: () => 'Poprzedni miesiąc',
    labelDayButton: (date, modifiers) => {
        let label = longDate(date);
        if (modifiers.today) label = `Dzisiaj, ${label}`;
        if (modifiers.selected) label = `${label}, wybrany`;
        return label;
    },
    labelGridcell: (date, modifiers) =>
        modifiers?.today ? `Dzisiaj, ${longDate(date)}` : longDate(date),
};
