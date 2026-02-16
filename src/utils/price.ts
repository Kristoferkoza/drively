/**
 * Options for price formatting helpers.
 */
export interface FormatPriceOptions {
    /**
     * Whether to include decimal places (e.g. `,00`).
     * Defaults to `false` (no decimals).
     */
    withDecimals?: boolean;
}

/**
 * Formats a numeric price using Polish locale rules (`pl-PL`).
 *
 * - Uses thousands separators appropriate for Poland.
 * - Does not add a currency symbol (e.g. "zł") and does not enforce decimals.
 *
 * @param price - The numeric price value to format.
 * @returns The formatted price string (e.g. `3499` -> `"3 499"`).
 *
 * @example
 * formatPrice(3499); // "3 499"
 */
export const formatPrice = (price: number) => price.toLocaleString('pl-PL');

/**
 * Formats a numeric price as a currency amount using `Intl.NumberFormat`.
 *
 * By default it formats as Polish Złoty (PLN) in the `pl-PL` locale.
 *
 * @param price - The numeric price value to format.
 * @param currency - ISO 4217 currency code (defaults to `"PLN"`).
 * @param options - Formatting options.
 * @param options.withDecimals - Include decimals (e.g. `"3 499,00 zł"`). If `false`, decimals are omitted (e.g. `"3 499 zł"`).
 * @returns The formatted currency string.
 *
 * @example
 * formatPriceWithCurrency(3499); // "3 499 zł"
 * @example
 * formatPriceWithCurrency(3499, "PLN", { withDecimals: true }); // "3 499,00 zł"
 */
export const formatPriceWithCurrency = (
    price: number,
    currency: string = 'PLN',
    { withDecimals = false }: FormatPriceOptions = {},
) =>
    new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency,
        minimumFractionDigits: withDecimals ? 2 : 0,
        maximumFractionDigits: withDecimals ? 2 : 0,
    }).format(price);
