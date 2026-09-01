import { View } from 'react-native';
import { Stack } from 'expo-router';

import { Screen, ScreenHeader } from '@/components/ui';
import { PostList } from '@/features/driverZone/PostList';

export default function DriverZoneMaterialsScreen() {
    return (
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Materiały' }} />

            {/* The same header the hub above and the article below carry:
                without it this middle layer read as a different product. */}
            <ScreenHeader eyebrow="Strefa Kierowcy" title="Materiały" />

            <View className="flex-1 gap-4 px-5 pt-4">
                <PostList
                    kind="EDUCATIONAL_MATERIAL"
                    searchPlaceholder="Szukaj w materiałach"
                    emptyTitle="Brak materiałów"
                    emptyDescription="Gdy redakcja opublikuje pierwsze materiały, zobaczysz je tutaj."
                    nouns={{
                        one: 'materiału',
                        few: 'materiałów',
                        many: 'materiałów',
                    }}
                />
            </View>
        </Screen>
    );
}
