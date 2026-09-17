import { Redirect, Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { SessionLoading } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { ActiveSchoolProvider } from '@/features/memberships/ActiveSchoolProvider';
import { useSession } from '@/lib/auth/session';
import { keys } from '@/lib/query/keys';
import { authRoutes } from '@/lib/routes';
import { useThemeColors } from '@/theme/useThemeColors';

export default function AppLayout() {
    const { status } = useSession();
    // Enabled only once signed in: an anonymous request would answer 401 and the
    // gate would read that as 'nothing owed' at the exact moment it matters least.
    const meQuery = useQuery({
        queryKey: keys.me.all,
        queryFn: fetchMe,
        enabled: status === 'authenticated',
    });
    const colors = useThemeColors();

    if (status === 'loading') return <SessionLoading />;
    if (status === 'guest')
        return <Redirect href={authRoutes.login.format()} />;

    // A changed legal document has to be accepted again before the app is usable.
    // The query is not awaited with a spinner: the app stays usable while the
    // answer travels, and the redirect happens when it arrives.
    if ((meQuery.data?.pendingLegalDocuments?.length ?? 0) > 0) {
        return <Redirect href={authRoutes.consents.format()} />;
    }

    // Behind the auth gate, so the active-school context reaches every
    // authenticated screen; a learner-only user resolves to `no-school`. The
    // native headers are themed here, so pushed screens follow the scheme.
    return (
        <ActiveSchoolProvider>
            <Stack
                screenOptions={{
                    headerShown: true,
                    headerStyle: { backgroundColor: colors.surface },
                    headerTintColor: colors.foreground,
                    headerShadowVisible: false,
                    contentStyle: { backgroundColor: colors.background },
                }}
            >
                {/* The tab bar already renders its own per-screen headers
                    (`headerShown: false` in `(tabs)/_layout.tsx`), but that only
                    covers the screens inside it. Without this override, this
                    Stack's own default header still wraps the whole group, with
                    no title set for it, so it falls back to the route's raw
                    segment name and the user sees the literal text "(tabs)". */}
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
        </ActiveSchoolProvider>
    );
}
