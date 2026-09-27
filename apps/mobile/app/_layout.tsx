import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Archivo_700Bold } from '@expo-google-fonts/archivo';
import {
    Manrope_400Regular,
    Manrope_700Bold,
    useFonts,
} from '@expo-google-fonts/manrope';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError } from '@/lib/api/client';
import { SessionProvider } from '@/lib/auth/session';
import { useAppStateFocus } from '@/lib/query/useAppStateFocus';
import { ThemeProvider } from '@/theme/ThemeProvider';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // A 4xx is the server's answer and repeating it only delays the message;
            // a network failure (status 0) and a 5xx get their one retry.
            retry: (failureCount, error) => {
                if (
                    error instanceof ApiError &&
                    error.status >= 400 &&
                    error.status < 500
                ) {
                    return false;
                }
                return failureCount < 1;
            },
            staleTime: 30_000,
        },
    },
});

export default function RootLayout() {
    // Tells React Query when the app comes back from the background, so every
    // screen refetches what went stale instead of showing what it read before.
    useAppStateFocus();

    // Only weights 400/700 (the design system bans the rest); the RN font
    // families are named per weight, so the Text primitives pick them explicitly.
    const [fontsLoaded, fontError] = useFonts({
        Manrope_400Regular,
        Manrope_700Bold,
        Archivo_700Bold,
    });

    // Wait for fonts, but never block forever: on a load error fall through and
    // render with the system font rather than showing a blank screen.
    if (!fontsLoaded && !fontError) return null;

    return (
        <QueryClientProvider client={queryClient}>
            <SessionProvider>
                <ThemeProvider>
                    <SafeAreaProvider>
                        <StatusBar style="auto" />
                        <Stack screenOptions={{ headerShown: false }} />
                    </SafeAreaProvider>
                </ThemeProvider>
            </SessionProvider>
        </QueryClientProvider>
    );
}
