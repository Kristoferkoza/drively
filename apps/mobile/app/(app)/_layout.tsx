import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/lib/auth/session';
import { useThemeColors } from '@/theme/useThemeColors';

export default function AppLayout() {
    const { status } = useSession();
    const colors = useThemeColors();

    if (status === 'loading') return null;
    if (status === 'guest') return <Redirect href="/login" />;

    // Theme the native headers (course sub-screens) and the card background so
    // pushed screens and transitions follow the active light/dark scheme.
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.foreground,
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.background },
            }}
        />
    );
}
