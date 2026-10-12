import { formatIsoDate } from '@/lib/formatters/date';

export type SettlementPeriodPreset = 'current' | 'previous';

interface SettlementPeriod {
    od: string;
    do: string;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** The school's calendar month, so a payout period never starts on the wrong side of midnight. */
export const getSettlementPeriod = (
    preset: SettlementPeriodPreset,
    today: Date,
): SettlementPeriod => {
    const todayIso = formatIsoDate(today);
    const [year = 0, month = 0] = todayIso.split('-').map(Number);

    if (preset === 'current') {
        return { od: `${year}-${pad(month)}-01`, do: todayIso };
    }

    const previousYear = month === 1 ? year - 1 : year;
    const previousMonth = month === 1 ? 12 : month - 1;
    // Day 0 of the next month is the last day of this one.
    const lastDay = new Date(
        Date.UTC(previousYear, previousMonth, 0),
    ).getUTCDate();
    return {
        od: `${previousYear}-${pad(previousMonth)}-01`,
        do: `${previousYear}-${pad(previousMonth)}-${pad(lastDay)}`,
    };
};

/** No dates in the address is the backend's default, the current month. */
export const matchSettlementPreset = (
    period: SettlementPeriod,
    today: Date,
): SettlementPeriodPreset | null => {
    if (!period.od && !period.do) return 'current';

    return (
        (['current', 'previous'] as const).find((preset) => {
            const candidate = getSettlementPeriod(preset, today);
            return candidate.od === period.od && candidate.do === period.do;
        }) ?? null
    );
};
