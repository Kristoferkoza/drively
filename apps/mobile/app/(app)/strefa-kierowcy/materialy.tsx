import { Stack } from 'expo-router';

import { Screen } from '@/components/ui';
import { PostList } from '@/features/driverZone/PostList';

export default function DriverZoneMaterialsScreen() {
    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Materiały' }} />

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
        </Screen>
    );
}
