import { Redirect, Stack } from 'expo-router';

import { SessionLoading } from '@/components/ui';
import { ActiveSchoolProvider } from '@/features/memberships/ActiveSchoolProvider';
import { useSession } from '@/lib/auth/session';
import { useThemeColors } from '@/theme/useThemeColors';

export default function AppLayout() {
    const { status } = useSession();
    const colors = useThemeColors();

    if (status === 'loading') return <SessionLoading />;
    if (status === 'guest') return <Redirect href="/login" />;

    // Behind the auth gate: the active-school context (memberships + selection)
    // is available to every authenticated screen. Learner-only users resolve to
    // the 'no-school' state and simply never see the school-work entry.
    // Theme the native headers (course sub-screens) and the card background so
    // pushed screens and transitions follow the active light/dark scheme.
    return (
        <ActiveSchoolProvider>
            <Stack
                screenOptions={{
                    headerShown: false,
                    headerStyle: { backgroundColor: colors.surface },
                    headerTintColor: colors.foreground,
                    headerShadowVisible: false,
                    contentStyle: { backgroundColor: colors.background },
                }}
            />
        </ActiveSchoolProvider>
    );
}
