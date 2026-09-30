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
import { offersEmptyDescription } from '@/features/memberships/emptyStates';
import { OfferCard } from '@/features/schoolOffers/OfferCard';
import { fetchSchoolOffers } from '@/features/schoolOffers/api';
import { BRAND_NAME } from '@/lib/brand';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/** Offers stay cards: each is an object with a decision attached, a price somebody defends. */
export default function SchoolOffersScreen() {
    const access = useSchoolAccess('pricing:view');
    const manage = useSchoolAccess('pricing:manage');
    const schoolUuid = access.schoolUuid;

    const offers = useQuery({
        queryKey: keys.school.offers(schoolUuid),
        queryFn: () => fetchSchoolOffers(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(offers.error);

    const items = offers.data ?? [];
    const notComparable = items.filter((offer) => !offer.isComparable).length;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the Screen,
    // which wraps the gate, so it is wired only once there is a school to ask about.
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
                                description={offersEmptyDescription(
                                    manage.allowed,
                                )}
                            />
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
