import { Stack } from 'expo-router';

import { useThemeColors } from '@/theme/useThemeColors';

// The Teoria tab owns a stack so its sub-screens (history, quizzes, exam) push
// with clean /teoria/... paths. Header theming mirrors the (app) stack, so a
// screen pushed inside this tab looks like one pushed from anywhere else.
//
// The default is no header: the hub and `kategorie/index` draw their own
// Tablica (DESIGN.md section 5), and a native bar above it would repeat the
// title they already carry. A route that wants the bar asks for it in its own
// `Stack.Screen`, the way historia, offline and the practice screens do, and
// that request wins over anything declared here: an in-screen `options` goes
// through `navigation.setOptions`.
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
