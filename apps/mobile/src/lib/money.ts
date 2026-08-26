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
export function formatPlnAmount(amount: number, currency: string): string {
    const value = amount.toFixed(2).replace('.', ',');
    return `${value} ${currency === 'PLN' ? 'zł' : currency}`;
}
