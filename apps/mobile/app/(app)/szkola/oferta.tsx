import { View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Tags } from 'lucide-react-native';

import {
    EmptyState,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { OfferCard } from '@/features/schoolOffers/OfferCard';
import { fetchSchoolOffers } from '@/features/schoolOffers/api';
import { BRAND_NAME } from '@/lib/brand';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's price list, read-only on purpose.
 *
 * Editing an offer means the price, the hours, the variants and the scope, and
 * changing any of them drops Drively's verification. That is a decision made
 * with the whole table in view, not a number retyped between lessons. What the
 * phone is good for is noticing the gap: which offers the search will not
 * compare, and what they are missing.
 *
 * Offers stay cards rather than rows. A card is for an object with a decision
 * attached (DESIGN.md §5), and each of these is exactly that: a price somebody
 * has to defend. The count that used to be a card of its own is a header stat,
 * because it is a fact about the list rather than an entry in it.
 */
export default function SchoolOffersScreen() {
    const access = useSchoolAccess('pricing:view');
    const schoolUuid = access.schoolUuid;

    const offers = useQuery({
        queryKey: ['school-offers', schoolUuid],
        queryFn: () => fetchSchoolOffers(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(offers.error);

    const items = offers.data ?? [];
    const notComparable = items.filter((offer) => !offer.isComparable).length;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it. Wired only
    // once there is a school to ask about: on the gate's refusal a pull would
    // otherwise call the endpoint with "undefined" in the path.
    const refresh = schoolUuid ? () => offers.refetch() : undefined;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Oferta' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do oferty szkoły."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Oferta"
                    stats={
                        offers.data
                            ? [
                                  {
                                      label: 'Kursy',
                                      value: String(items.length),
                                  },
                                  // Only when there is a gap to name.
                                  ...(notComparable > 0
                                      ? [
                                            {
                                                label: 'Poza porównaniem',
                                                value: String(notComparable),
                                            },
                                        ]
                                      : []),
                              ]
                            : []
                    }
                />

                <QueryState
                    isLoading={offers.isLoading}
                    isError={!!offers.error}
                    onRetry={offers.refetch}
                    errorText="Nie udało się wczytać oferty."
                >
                    {items.length > 0 ? (
                        <View className="gap-3 px-5 pt-5">
                            {notComparable > 0 && (
                                <Text className="text-dense text-muted-foreground">
                                    Oferty poza porównaniem kursant widzi na
                                    wizytówce, ale wyszukiwarka nie zestawia ich
                                    z konkurencją.
                                </Text>
                            )}

                            {items.map((offer) => (
                                <OfferCard key={offer.uuid} offer={offer} />
                            ))}

                            <Text className="pt-2 text-caption text-muted-foreground">
                                Ceny, warianty i zakres zmienia się w panelu na
                                komputerze, każda zmiana zdejmuje weryfikację{' '}
                                {BRAND_NAME}.
                            </Text>
                        </View>
                    ) : (
                        <View className="px-5 pt-6">
                            <EmptyState
                                icon={Tags}
                                title="Brak ofert"
                                description="Ta szkoła nie ma jeszcze żadnej oferty kursu."
                            />
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
