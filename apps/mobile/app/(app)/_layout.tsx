import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/lib/auth/session';

export default function AppLayout() {
    const { status } = useSession();

    if (status === 'loading') return null;
    if (status === 'guest') return <Redirect href="/login" />;

    return <Stack screenOptions={{ headerShown: false }} />;
}
