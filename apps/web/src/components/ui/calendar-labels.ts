import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import type { Labels } from 'react-day-picker';

// react-day-picker writes its screen-reader labels in English and `locale` does
// not reach them: they are literal strings in the library, not formatted dates.
// Only the labels a call site can reach are translated.
const longDate = (date: Date): string => format(date, 'PPPP', { locale: pl });

const labelDayButton: Labels['labelDayButton'] = (date, modifiers) => {
    let label = longDate(date);
    if (modifiers.today) label = `Dzisiaj, ${label}`;
    if (modifiers.selected) label = `${label}, wybrany`;
    return label;
};

// The dot on a `marked` day is decoration, so its meaning is read out with the date.
export const labelDayButtonWithMark =
    (markLabel: string): Labels['labelDayButton'] =>
    (date, modifiers, options, dateLib) => {
        const label = labelDayButton(date, modifiers, options, dateLib);
        return modifiers.marked ? `${label}, ${markLabel}` : label;
    };

export const polishCalendarLabels: Partial<Labels> = {
    labelNext: () => 'Następny miesiąc',
    labelPrevious: () => 'Poprzedni miesiąc',
    labelDayButton,
    labelGridcell: (date, modifiers) =>
        modifiers?.today ? `Dzisiaj, ${longDate(date)}` : longDate(date),
};
