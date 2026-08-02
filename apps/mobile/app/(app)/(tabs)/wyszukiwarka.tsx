import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight, MapPin, SearchX, Star } from 'lucide-react-native';

import {
    Card,
    EmptyState,
    Heading,
    Input,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import {
    SEARCH_CATEGORIES,
    fetchSchoolSearch,
    type SearchCategory,
    type SearchResult,
} from '@/features/discovery/api';
import { trackFunnelEvent } from '@/features/discovery/funnel';
import { describeResult } from '@/features/discovery/resultSummary';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const DEFAULT_CATEGORY: SearchCategory = 'B';

/**
 * Finding a driving school from a phone (L26-DISC-04).
 *
 * City-first, as the row's name says: a learner picks a school near where they
 * live, so the city is the query and everything else is a refinement. The
 * filters that belong at a desk (price ranges, radius sliders, verification
 * toggles) stay on the web; here the list answers the two questions worth
 * asking on a phone - what it costs and whether they can take me.
 */
export default function SearchScreen() {
    const [category, setCategory] = useState<SearchCategory>(DEFAULT_CATEGORY);
    const [city, setCity] = useState('');
    const [debouncedCity, setDebouncedCity] = useState('');

    // Typing a city name sends one request per pause, not per keystroke.
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedCity(city.trim()), 400);
        return () => clearTimeout(timer);
    }, [city]);

    const search = useQuery({
        queryKey: ['school-search', category, debouncedCity],
        queryFn: () =>
            fetchSchoolSearch({
                category,
                city: debouncedCity || undefined,
            }),
    });
    useAuthErrorSignOut(search.error);

    const items = search.data?.items ?? [];
    const totalCount = search.data?.totalCount ?? 0;

    // Same steps the web records, so the funnel report sees both halves of the
    // traffic instead of whichever one uses a laptop.
    useEffect(() => {
        if (!search.data) return;
        trackFunnelEvent(
            items.length === 0 ? 'SEARCH_NO_RESULTS' : 'SEARCH_RESULTS',
            { category },
        );
    }, [search.data, items.length, category]);

    return (
        <Screen edges={['top']} className="gap-4 p-6">
            <Heading>Znajdź szkołę</Heading>

            <View className="flex-row flex-wrap gap-2">
                {SEARCH_CATEGORIES.map((code) => (
                    <CategoryChip
                        key={code}
                        code={code}
                        isActive={code === category}
                        onPress={() => setCategory(code)}
                    />
                ))}
            </View>

            <Input
                value={city}
                onChangeText={setCity}
                placeholder="Miasto, np. Warszawa"
                autoCorrect={false}
                accessibilityLabel="Miasto"
            />

            <QueryState
                isLoading={search.isLoading}
                isError={!!search.error}
                onRetry={search.refetch}
                errorText="Nie udało się wczytać wyników."
            >
                {items.length === 0 ? (
                    <EmptyState
                        icon={SearchX}
                        title="Brak szkół"
                        description={
                            debouncedCity
                                ? `Nie znaleźliśmy szkoły w mieście ${debouncedCity}. Sprawdź pisownię albo poszukaj w większym mieście obok.`
                                : 'Wpisz miasto, żeby zobaczyć szkoły w okolicy.'
                        }
                    />
                ) : (
                    <>
                        <Text className="text-sm text-muted-foreground">
                            {`Szkoły z kategorią ${category}: ${totalCount}`}
                        </Text>
                        <FlatList
                            data={items}
                            keyExtractor={(item) => item.uuid}
                            ItemSeparatorComponent={() => (
                                <View className="h-3" />
                            )}
                            renderItem={({ item }) => (
                                <SearchResultCard school={item} />
                            )}
                        />
                    </>
                )}
            </QueryState>
        </Screen>
    );
}

function CategoryChip({
    code,
    isActive,
    onPress,
}: {
    code: SearchCategory;
    isActive: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`Kategoria ${code}`}
            onPress={onPress}
            className={`min-h-[44px] justify-center rounded-full border px-4 ${
                isActive
                    ? 'border-primary bg-primary'
                    : 'border-border bg-muted'
            }`}
        >
            <Text
                className={`text-sm ${
                    isActive ? 'text-primary-foreground' : 'text-foreground'
                }`}
            >
                {code}
            </Text>
        </Pressable>
    );
}

function SearchResultCard({ school }: { school: SearchResult }) {
    const colors = useThemeColors();
    const summary = describeResult(school);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={school.name}
            onPress={() => {
                trackFunnelEvent('SCHOOL_OPENED', { schoolUuid: school.uuid });
                router.push(`/szkola-jazdy/${school.uuid}`);
            }}
            className="active:opacity-80"
        >
            <Card className="gap-2">
                <View className="flex-row items-start gap-3">
                    <View className="flex-1 gap-1">
                        <Text weight="bold">{school.name}</Text>
                        <View className="flex-row items-center gap-1">
                            <MapPin
                                size={14}
                                color={colors['muted-foreground']}
                            />
                            <Text className="text-sm text-muted-foreground">
                                {summary.location}
                            </Text>
                        </View>
                    </View>
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </View>

                <View className="flex-row flex-wrap items-center gap-3">
                    <Text weight="bold">{summary.price}</Text>
                    {summary.rating ? (
                        <View className="flex-row items-center gap-1">
                            <Star size={14} color={colors.primary} />
                            <Text className="text-sm">{summary.rating}</Text>
                        </View>
                    ) : null}
                </View>

                <Text className="text-sm text-muted-foreground">
                    {summary.availability}
                </Text>
            </Card>
        </Pressable>
    );
}
