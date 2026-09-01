/**
 * A Polish amount already expressed in whole currency units: 4800 -> "4800,00 zł".
 *
 * Only the payments module stores money in grosze (minor units); everywhere
 * else, including a school's course-offer price, the backend already sends
 * plain zloty (`SchoolCourseOffer.base_price` is a `PositiveIntegerField`
 * with no minor-unit scaling), so this formatter never divides. Reach for
 * `formatAmount` in `@/features/payments/presentation` instead when the
 * field actually is a payment amount.
 */
// A non-breaking space, the Polish thousands separator. A regular space would
// let "417 460,00 zł" break across two lines mid-number, which is worse than no
// separator at all.
const NBSP = ' ';

export function formatPlnAmount(amount: number, currency: string): string {
    const [whole, fraction] = amount.toFixed(2).split('.');
    // Grouped from the right, so a school's turnover reads as "417 460,00 zł"
    // rather than as one nine-digit run nobody can scan.
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    return `${grouped},${fraction} ${currency === 'PLN' ? 'zł' : currency}`;
}
