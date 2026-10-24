import { View } from 'react-native';
import { Stack } from 'expo-router';

import { Screen, ScreenHeader } from '@/components/ui';
import { PostList } from '@/features/driverZone/PostList';

export default function DriverZoneLegalUpdatesScreen() {
    return (
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Aktualności prawne' }} />

            {/* The same header the hub above and the article below carry:
                without it this middle layer read as a different product. */}
            <ScreenHeader
                eyebrow="Strefa kierowcy"
                title="Aktualności prawne"
            />

            <View className="flex-1 gap-4 px-5 pt-4">
                <PostList
                    kind="LEGAL_UPDATE"
                    searchPlaceholder="Szukaj w aktualnościach"
                    emptyTitle="Brak aktualności"
                    emptyDescription="Gdy pojawi się zmiana w przepisach, opiszemy ją tutaj."
                    nouns={{ one: 'wpisu', few: 'wpisów', many: 'wpisów' }}
                />
            </View>
        </Screen>
    );
}
