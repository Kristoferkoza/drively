import { Redirect, Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { SessionLoading } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { ActiveSchoolProvider } from '@/features/memberships/ActiveSchoolProvider';
import { useSession } from '@/lib/auth/session';
import { useThemeColors } from '@/theme/useThemeColors';

export default function AppLayout() {
    const { status } = useSession();
    // Enabled only once signed in: an anonymous request would answer 401 and the
    // gate would read that as 'nothing owed' at the exact moment it matters least.
    const meQuery = useQuery({
        queryKey: ['me'],
        queryFn: fetchMe,
        enabled: status === 'authenticated',
    });
    const colors = useThemeColors();

    if (status === 'loading') return <SessionLoading />;
    if (status === 'guest') return <Redirect href="/login" />;

    // A legal document that changed has to be accepted again before the app is
    // usable, exactly as the web panel does it (L26-MOB-A04). The query is not
    // awaited with a spinner: the app stays usable while the answer travels, and
    // the redirect happens when it arrives. Somebody who owes a document for the
    // few hundred milliseconds before that is not a problem the gate exists for.
    if ((meQuery.data?.pendingLegalDocuments?.length ?? 0) > 0) {
        return <Redirect href="/zgody" />;
    }

    // Behind the auth gate: the active-school context (memberships + selection)
    // is available to every authenticated screen. Learner-only users resolve to
    // the 'no-school' state and simply never see the school-work entry.
    // Theme the native headers (course sub-screens) and the card background so
    // pushed screens and transitions follow the active light/dark scheme.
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
