import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';

import { type SchoolOffer } from './api';
import { missingForComparison, offerAvailability } from './comparability';

/**
 * One course offer as its own school reads it.
 *
 * The price and the hours are the identity of the offer; the comparability line
 * is the part worth a phone screen, because it is the difference between being
 * listed and being lined up next to the competition.
 */
export function OfferCard({ offer }: { offer: SchoolOffer }) {
    const availability = offerAvailability(offer);
    const missing = missingForComparison(offer);

    return (
        <Card className="gap-3">
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                    <Text weight="bold">
                        {offer.name || offer.categoryName}
                    </Text>
                    <Text className="text-dense text-muted-foreground">
                        {`${offer.categoryName} · ${offer.theoryHours} h teorii · ${offer.practiceHours} h jazd`}
                    </Text>
                </View>
                <Badge variant={availability.variant}>
                    {availability.label}
                </Badge>
            </View>

            <View className="gap-1">
                <Text weight="bold" className="text-section">
                    {formatPlnAmount(offer.basePrice, 'PLN')}
                </Text>
                <Text className="text-caption text-muted-foreground">
                    {[
                        offer.priceSourceLabel || 'Źródło ceny nieokreślone',
                        offer.installmentsAvailable ? 'raty' : null,
                        offer.nextCourseStart
                            ? `start ${formatDate(offer.nextCourseStart)}`
                            : null,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
            </View>

            {/* No "Porównywalna" badge: most offers are, so it marked the rule
                and left two chips on every card (DESIGN.md §5). The absence of
                the warning block below is the signal, and the verification line
                is the evidence for it. */}
            {offer.isComparable ? (
                offer.verifiedAt && (
                    <Text className="text-caption text-muted-foreground">
                        {`Zweryfikowana ${formatDate(offer.verifiedAt)}${
                            offer.verifiedByName
                                ? ` przez ${offer.verifiedByName}`
                                : ''
                        }`}
                    </Text>
                )
            ) : (
                <View className="gap-1 border-l-4 border-warning pl-3">
                    <Text className="text-dense">Nie trafia do porównania</Text>
                    <Text className="text-caption text-muted-foreground">
                        {`Brakuje: ${missing.join(', ')}.`}
                    </Text>
                </View>
            )}
        </Card>
    );
}
