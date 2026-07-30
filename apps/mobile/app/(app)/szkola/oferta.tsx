import { FlatList, View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Tags } from 'lucide-react-native';

import { Card, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { OfferCard } from '@/features/schoolOffers/OfferCard';
import { fetchSchoolOffers } from '@/features/schoolOffers/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's price list, read-only on purpose.
 *
 * Editing an offer means the price, the hours, the variants and the scope, and
 * changing any of them drops Drively's verification. That is a decision made with
 * the whole table in view, not a number retyped between lessons. What the phone
 * is good for is noticing the gap: which offers the search will not compare, and
 * what they are missing.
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

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Oferta' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do oferty szkoły."
            >
                <QueryState
                    isLoading={offers.isLoading}
                    isError={!!offers.error}
                    onRetry={offers.refetch}
                    errorText="Nie udało się wczytać oferty."
                >
                    <FlatList
                        className="flex-1"
                        data={items}
                        keyExtractor={(offer) => offer.uuid}
                        renderItem={({ item }) => <OfferCard offer={item} />}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={offers.refetch}
                        refreshing={offers.isRefetching}
                        ListHeaderComponent={
                            notComparable > 0 ? (
                                <Card className="mb-3 border-l-4 border-warning">
                                    <Text className="text-sm">
                                        {`Oferty poza porównaniem: ${notComparable}`}
                                    </Text>
                                    <Text className="text-xs text-muted-foreground">
                                        Kursant widzi je na wizytówce, ale
                                        wyszukiwarka nie zestawia ich z
                                        konkurencją.
                                    </Text>
                                </Card>
                            ) : null
                        }
                        ListFooterComponent={
                            items.length > 0 ? (
                                <Text className="pt-4 text-xs text-muted-foreground">
                                    Ceny, warianty i zakres zmienia się w panelu
                                    na komputerze — każda zmiana zdejmuje
                                    weryfikację Drively.
                                </Text>
                            ) : null
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={Tags}
                                title="Brak ofert"
                                description="Ta szkoła nie ma jeszcze żadnej oferty kursu."
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
