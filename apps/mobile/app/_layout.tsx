import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import {
    Archivo_400Regular,
    Archivo_700Bold,
} from '@expo-google-fonts/archivo';
import {
    Manrope_400Regular,
    Manrope_700Bold,
    useFonts,
} from '@expo-google-fonts/manrope';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider } from '@/lib/auth/session';
import { ThemeProvider } from '@/theme/ThemeProvider';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: 1, staleTime: 30_000 },
    },
});

export default function RootLayout() {
    // Only weights 400/700 (the design system bans the rest); the RN font
    // families are named per weight, so the Text primitives pick them explicitly.
    const [fontsLoaded, fontError] = useFonts({
        Manrope_400Regular,
        Manrope_700Bold,
        Archivo_400Regular,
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
