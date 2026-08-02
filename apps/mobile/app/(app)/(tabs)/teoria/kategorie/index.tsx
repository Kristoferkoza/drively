import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Lock, Search } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { CategoryCard } from '@/features/theory/CategoryCard';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchTheoryAccess,
    fetchTheoryCategories,
} from '@/features/theory/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Topic grid. Subscription-gated like the practice modes, so we resolve access
// before fetching the categories.
export default function CategoriesScreen() {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const code = params.licenseCategory || DEFAULT_LICENSE_CATEGORY;
    const router = useRouter();

    const accessQuery = useQuery({
        queryKey: ['theory', 'access'],
        queryFn: fetchTheoryAccess,
    });
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;

    const categoriesQuery = useQuery({
        queryKey: ['theory', 'category-list', code],
        queryFn: () => fetchTheoryCategories(code),
        enabled: accessQuery.isSuccess && hasAccess,
    });
    useAuthErrorSignOut(accessQuery.error ?? categoriesQuery.error);

    return (
        <Screen edges={[]}>
            <Stack.Screen options={{ headerShown: true, title: 'Kategorie' }} />
            {renderContent()}
        </Screen>
    );

    function renderContent() {
        if (accessQuery.isLoading || (hasAccess && categoriesQuery.isLoading)) {
            return (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator />
                </View>
            );
        }

        if (!hasAccess) {
            return (
                <EmptyState
                    icon={Lock}
                    title="Funkcja subskrypcyjna"
                    description="Nauka z kategorii wymaga aktywnej subskrypcji. Aktywuj ją w panelu webowym Drively."
                    className="flex-1"
                />
            );
        }

        if (categoriesQuery.error) {
            return (
                <View className="flex-1 items-center justify-center gap-3 p-6">
                    <Text className="text-destructive">
                        Nie udało się wczytać kategorii.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => categoriesQuery.refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            );
        }

        return (
            <FlatList
                data={categoriesQuery.data ?? []}
                keyExtractor={(category) => category.id}
                renderItem={({ item }) => (
                    <CategoryCard
                        category={item}
                        onPress={() =>
                            router.push({
                                pathname: '/teoria/kategorie/[categoryId]',
                                params: {
                                    categoryId: item.id,
                                    licenseCategory: code,
                                    name: item.name,
                                },
                            })
                        }
                    />
                )}
                contentContainerClassName="gap-3 p-6"
                ListEmptyComponent={
                    <EmptyState
                        icon={Search}
                        title="Brak kategorii"
                        description="Dla tej kategorii prawa jazdy nie ma jeszcze tematów."
                    />
                }
            />
        );
    }
}
