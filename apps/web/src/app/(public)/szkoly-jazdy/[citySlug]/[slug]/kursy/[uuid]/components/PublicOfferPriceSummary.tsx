import { Heading } from '@/components/Heading';
import { DetailItem, DetailList } from '@/components/detail-list';

import { formatMoney } from '@/lib/formatters/money';

import type { SchoolCourse } from '../../../../../lib/schemas';

interface PublicOfferPriceSummaryProps {
    offer: SchoolCourse;
}

// The visitor sees what adds up to the total before deciding, so the offer
// carries no asterisks: the cheapest variant and the cheapest mandatory theory
// option make the sum, and paid extras are named next to it, outside the total.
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
            <Heading level={2} size="sm" id="oferta-cena">
                Co składa się na cenę
            </Heading>

            <DetailList unstyled className="space-y-2 text-sm">
                <DetailItem
                    label={`Kurs${cheapestVariant ? ` · ${cheapestVariant.name}` : ''}`}
                    className="flex items-baseline justify-between gap-3"
                    valueClassName="font-bold tabular-nums"
                    unstyled
                >
                    {formatMoney(basePrice)}
                </DetailItem>

                {cheapestTheoryOption && (
                    <DetailItem
                        label={`Teoria · ${cheapestTheoryOption.name}`}
                        className="flex items-baseline justify-between gap-3"
                        valueClassName="tabular-nums"
                        unstyled
                    >
                        {theoryDelta > 0 ? formatMoney(theoryDelta) : 'w cenie'}
                    </DetailItem>
                )}

                <DetailItem
                    label="Razem od"
                    className="border-border flex items-baseline justify-between gap-3 border-t pt-2"
                    labelClassName="font-bold"
                    valueClassName="text-primary-text font-heading text-xl font-bold tabular-nums"
                    unstyled
                >
                    {formatMoney(total)}
                </DetailItem>
            </DetailList>

            {offer.serviceAddons.length > 0 && (
                <p className="text-muted-foreground text-xs">
                    Poza tą kwotą płatne są usługi dodatkowe:{' '}
                    {offer.serviceAddons.map((addon) => addon.name).join(', ')}.
                    Wybierasz je sam, nie wchodzą do ceny kursu.
                </p>
            )}
        </section>
    );
};
