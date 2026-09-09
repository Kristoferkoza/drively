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
            {/* The hub draws no header, but its title is still read: on iOS a
                pushed screen's back button carries the previous route's title,
                and `getHeaderTitle` falls back to the raw segment when none is
                set, so every screen pushed from here offered a back button
                labelled "index". */}
            <Stack.Screen name="index" options={{ title: 'Teoria' }} />
        </Stack>
    );
}
