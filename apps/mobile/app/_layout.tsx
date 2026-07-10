import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider } from '@/lib/auth/session';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: 1, staleTime: 30_000 },
    },
});

export default function RootLayout() {
    return (
        <QueryClientProvider client={queryClient}>
            <SessionProvider>
                <SafeAreaProvider>
                    <StatusBar style="dark" />
                    <Stack screenOptions={{ headerShown: false }} />
                </SafeAreaProvider>
            </SessionProvider>
        </QueryClientProvider>
    );
}
