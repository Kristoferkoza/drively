import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Lock, Search } from 'lucide-react-native';
import {
    Extrapolation,
    interpolate,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
} from 'react-native-reanimated';

import {
    EmptyState,
    Group,
    QueryState,
    Screen,
    ScreenHeader,
    mapRows,
} from '@/components/ui';
import { CategoryRow } from '@/features/theory/CategoryRow';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchTheoryAccess,
    fetchTheoryCategories,
} from '@/features/theory/api';
import { BRAND_NAME } from '@/lib/brand';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { theoryRoutes } from '@/lib/routes';
import { useMotion } from '@/theme/motion';

// How far the header shrinks by the time the scroll has moved this many
// logical pixels. Short enough that the effect is felt on a normal flick,
// long enough that a small overscroll bounce does not visibly condense it.
const COLLAPSE_DISTANCE = 120;

/** Subscription-gated like the practice modes, so access resolves before the topics are fetched. */
export default function CategoriesScreen() {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const code = params.licenseCategory || DEFAULT_LICENSE_CATEGORY;
    const router = useRouter();

    const accessQuery = useQuery({
        queryKey: keys.theory.access,
        queryFn: fetchTheoryAccess,
    });
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;

    const categoriesQuery = useQuery({
        queryKey: keys.theory.categoryList(code),
        queryFn: () => fetchTheoryCategories(code),
        enabled: accessQuery.isSuccess && hasAccess,
    });
    useAuthErrorSignOut(accessQuery.error ?? categoriesQuery.error);

    const categories = categoriesQuery.data ?? [];
    const done = categories.reduce(
        (sum, category) => sum + category.completedQuestions,
        0,
    );
    const total = categories.reduce(
        (sum, category) => sum + category.totalQuestions,
        0,
    );

    const motion = useMotion();
    const scrollY = useSharedValue(0);
    const scrollHandler = useAnimatedScrollHandler((event) => {
        scrollY.value = event.contentOffset.y;
    });
    // The title stays full size, so what shrinks is the plate's weight, not the
    // fact somebody opened this screen to read. Reduced motion holds both at rest
    // rather than scaling the animation down (DESIGN.md asks for off, not shorter).
    const headerStyle = useAnimatedStyle(() => {
        if (!motion.enabled) return {};

        const progress = interpolate(
            scrollY.value,
            [0, COLLAPSE_DISTANCE],
            [0, 1],
            Extrapolation.CLAMP,
        );

        return {
            paddingTop: interpolate(progress, [0, 1], [24, 12]),
            paddingBottom: interpolate(progress, [0, 1], [24, 12]),
        };
    });
    const statsStyle = useAnimatedStyle(() => {
        if (!motion.enabled) return {};

        const progress = interpolate(
            scrollY.value,
            [0, COLLAPSE_DISTANCE],
            [0, 1],
            Extrapolation.CLAMP,
        );

        return { opacity: 1 - progress };
    });

    return (
        <Screen
            scroll
            edges={[]}
            className="pb-6"
            onRefresh={() =>
                Promise.all([accessQuery.refetch(), categoriesQuery.refetch()])
            }
            onScroll={scrollHandler}
            scrollEventThrottle={16}
        >
            {/* Pushed like every theory screen but the hub, so it asks for the bar
                back, and with it the back arrow and the status bar inset. */}
            <Stack.Screen options={{ headerShown: true, title: 'Kategorie' }} />

            <ScreenHeader
                // The licence category is a real short fact, which is what the
                // plate is for.
                plate={code}
                eyebrow="Teoria"
                title="Kategorie"
                style={headerStyle}
                statsStyle={statsStyle}
                stats={
                    // Nothing is claimed before the topics arrive: "0 z 0" from
                    // a request still in flight is an answer nobody gave.
                    categoriesQuery.data
                        ? [
                              {
                                  label: 'Tematy',
                                  value: String(categories.length),
                              },
                              {
                                  label: 'Przerobione',
                                  value: `${done} z ${total}`,
                              },
                          ]
                        : []
                }
            />

            {!hasAccess && accessQuery.isSuccess ? (
                <View className="px-5 pt-6">
                    <EmptyState
                        icon={Lock}
                        title="Funkcja subskrypcyjna"
                        description={`Nauka z kategorii wymaga aktywnej subskrypcji. Aktywuj ją w panelu webowym ${BRAND_NAME}.`}
                    />
                </View>
            ) : (
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję kategorie"
                    isLoading={
                        accessQuery.isLoading ||
                        (hasAccess && categoriesQuery.isLoading)
                    }
                    isError={!!categoriesQuery.error}
                    onRetry={categoriesQuery.refetch}
                    errorText="Nie udało się wczytać kategorii."
                >
                    {categories.length > 0 ? (
                        <Group>
                            {mapRows(categories, (category, { last }) => (
                                <CategoryRow
                                    key={category.id}
                                    category={category}
                                    last={last}
                                    onPress={() =>
                                        router.push({
                                            pathname:
                                                theoryRoutes.category.format({
                                                    categoryId: category.id,
                                                }),
                                            params: {
                                                licenseCategory: code,
                                                name: category.name,
                                            },
                                        })
                                    }
                                />
                            ))}
                        </Group>
                    ) : (
                        <View className="px-5 pt-6">
                            <EmptyState
                                icon={Search}
                                title="Brak kategorii"
                                description="Tematy pojawią się, gdy oficjalna baza pytań obejmie tę kategorię prawa jazdy. Do tego czasu wybierz inną kategorię."
                            />
                        </View>
                    )}
                </QueryState>
            )}
        </Screen>
    );
}
