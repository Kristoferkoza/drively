import { Stack } from 'expo-router';

import { Screen } from '@/components/ui';
import { PostList } from '@/features/driverZone/PostList';

export default function DriverZoneLegalUpdatesScreen() {
    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Aktualności prawne' }}
            />

            <PostList
                kind="LEGAL_UPDATE"
                searchPlaceholder="Szukaj w aktualnościach"
                emptyTitle="Brak aktualności"
                emptyDescription="Gdy pojawi się zmiana w przepisach, opiszemy ją tutaj."
                nouns={{ one: 'wpisu', few: 'wpisów', many: 'wpisów' }}
            />
        </Screen>
    );
}
