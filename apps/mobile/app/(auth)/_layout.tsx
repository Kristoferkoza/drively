import { View } from 'react-native';
import { Redirect, Stack } from 'expo-router';

import { SessionLoading, SessionStorageNotice } from '@/components/ui';
import { useSession } from '@/lib/auth/session';
import { tabRoutes } from '@/lib/routes';

export default function AuthLayout() {
    const { status, storageFailed, retryStorage } = useSession();

    if (status === 'loading') return <SessionLoading />;
    if (status === 'authenticated')
        return <Redirect href={tabRoutes.home.format()} />;

    // The notice sits above the stack rather than replacing it: a keystore that
    // refused to read may still write, so signing in again is a real way out and
    // must stay one tap away.
    return (
        <View className="flex-1">
            {storageFailed && <SessionStorageNotice onRetry={retryStorage} />}
            <Stack screenOptions={{ headerShown: false }} />
        </View>
    );
}
