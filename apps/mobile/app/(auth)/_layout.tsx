import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/lib/auth/session';

export default function AuthLayout() {
    const { status } = useSession();

    if (status === 'loading') return null;
    if (status === 'authenticated') return <Redirect href="/" />;

    return <Stack screenOptions={{ headerShown: false }} />;
}
