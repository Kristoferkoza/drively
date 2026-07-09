import { LOCALE } from './date';

export interface FormatMoneyOptions {
    currency?: string;
    withDecimals?: boolean;
}

export const formatMoney = (
    amount: number,
    { currency = 'PLN', withDecimals = false }: FormatMoneyOptions = {},
): string =>
    new Intl.NumberFormat(LOCALE, {
        style: 'currency',
        currency,
        minimumFractionDigits: withDecimals ? 2 : 0,
        maximumFractionDigits: withDecimals ? 2 : 0,
    }).format(amount);

export const formatCompactMoney = (
    amount: number,
    { currency = 'PLN' }: Pick<FormatMoneyOptions, 'currency'> = {},
): string =>
    new Intl.NumberFormat(LOCALE, {
        style: 'currency',
        currency,
        notation: 'compact',
        maximumFractionDigits: 0,
    }).format(amount);

export const formatChartMoneyTick = (value: number | string): string => {
    const amount = Number(value);

    return Number.isFinite(amount) ? formatCompactMoney(amount) : '-';
};
