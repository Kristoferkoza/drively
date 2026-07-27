import { formatMoney } from '@/lib/formatters/money';

import type { SchoolCourse } from '../../../../../lib/schemas';

interface PublicOfferPriceSummaryProps {
    offer: SchoolCourse;
}

/**
 * Itemised price shown before the sign-up call to action.
 *
 * The visitor sees what adds up to the total before deciding, so the offer
 * carries no asterisks: the cheapest variant and the cheapest mandatory theory
 * option make the sum, and paid extras are named next to it, outside the total
 * (design mockup 05-publiczna-strona-szkoly).
 */
export const PublicOfferPriceSummary = ({
    offer,
}: PublicOfferPriceSummaryProps) => {
    const cheapestVariant =
        offer.variants.length > 0
            ? offer.variants.reduce((cheapest, variant) =>
                  variant.price < cheapest.price ? variant : cheapest,
              )
            : null;
    const cheapestTheoryOption =
        offer.theoryOptions.length > 0
            ? offer.theoryOptions.reduce((cheapest, option) =>
                  option.priceDelta < cheapest.priceDelta ? option : cheapest,
              )
            : null;

    const basePrice = cheapestVariant?.price ?? offer.price;
    const theoryDelta = cheapestTheoryOption?.priceDelta ?? 0;
    const total = basePrice + theoryDelta;

    return (
        <section
            className="border-border bg-card space-y-3 rounded-md border p-6"
            aria-labelledby="oferta-cena"
        >
            <h2 id="oferta-cena" className="font-heading text-base font-bold">
                Co składa się na cenę
            </h2>

            <dl className="space-y-2 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                    <dt>
                        Kurs
                        {cheapestVariant ? ` · ${cheapestVariant.name}` : null}
                    </dt>
                    <dd className="font-bold tabular-nums">
                        {formatMoney(basePrice)}
                    </dd>
                </div>

                {cheapestTheoryOption ? (
                    <div className="flex items-baseline justify-between gap-3">
                        <dt>Teoria · {cheapestTheoryOption.name}</dt>
                        <dd className="tabular-nums">
                            {theoryDelta > 0
                                ? formatMoney(theoryDelta)
                                : 'w cenie'}
                        </dd>
                    </div>
                ) : null}

                <div className="border-border flex items-baseline justify-between gap-3 border-t pt-2">
                    <dt className="font-bold">Razem od</dt>
                    <dd className="text-primary-text font-heading text-xl font-bold tabular-nums">
                        {formatMoney(total)}
                    </dd>
                </div>
            </dl>

            {offer.serviceAddons.length > 0 ? (
                <p className="text-muted-foreground text-xs">
                    Poza tą kwotą płatne są usługi dodatkowe:{' '}
                    {offer.serviceAddons.map((addon) => addon.name).join(', ')}.
                    Wybierasz je sam, nie wchodzą do ceny kursu.
                </p>
            ) : null}
        </section>
    );
};
