// A Polish amount already expressed in whole currency units. Only the payments
// module stores money in grosze, so this formatter never divides; reach for
// `formatAmount` in `@/features/payments/presentation` for a payment amount.

// A non-breaking space, the Polish thousands separator. A regular space would
// let "417 460 zł" break across two lines mid-number.
const NBSP = ' ';

export function formatPlnAmount(
    amount: number,
    currency: string,
    // A price is a whole number of zloty and ",00" on every offer card is
    // noise, which is why the web panel drops it as well
    // (`apps/web/src/lib/formatters/money.ts`). A ledger keeps the grosze even
    // when they are zero: a receipt states what was charged to the last grosz,
    // and a column of amounts has to line up.
    { grosze = 'auto' }: { grosze?: 'auto' | 'always' } = {},
): string {
    const [whole, fraction] = amount.toFixed(2).split('.');
    // Grouped from the right, so a school's turnover reads as "417 460 zł"
    // rather than as one nine-digit run nobody can scan.
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    const unit = currency === 'PLN' ? 'zł' : currency;

    return grosze === 'auto' && fraction === '00'
        ? `${grouped} ${unit}`
        : `${grouped},${fraction} ${unit}`;
}
