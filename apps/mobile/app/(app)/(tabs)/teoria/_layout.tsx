import { Stack } from 'expo-router';

import { useThemeColors } from '@/theme/useThemeColors';

// The default is no header: the hub and `kategorie/index` draw their own
// Tablica, and a native bar would repeat the title. A route that wants the bar
// asks in its own `Stack.Screen`, and an in-screen `options` wins over this.
export default function TheoryLayout() {
    const colors = useThemeColors();
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.foreground,
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.background },
            }}
        >
            {/* The hub draws no header, but on iOS a pushed screen's back button carries this title,
                and without one `getHeaderTitle` falls back to "index". */}
            <Stack.Screen name="index" options={{ title: 'Teoria' }} />
        </Stack>
    );
}
