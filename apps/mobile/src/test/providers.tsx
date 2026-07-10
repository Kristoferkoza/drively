import { type ReactElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    render,
    renderHook,
    type RenderOptions,
} from '@testing-library/react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { SessionProvider } from '@/lib/auth/session';

// Static safe-area metrics so children render synchronously in tests (the real
// provider renders null until an onLayout that never fires under the test
// renderer). Phone-ish frame + notch insets.
const TEST_METRICS: Metrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

// Fresh client per render: no retries (fail fast on error-state tests), no cache
// carryover, nothing stale.
export function createTestQueryClient(): QueryClient {
    return new QueryClient({
        defaultOptions: {
            queries: { retry: false, gcTime: 0, staleTime: 0 },
            mutations: { retry: false },
        },
    });
}

// Mirrors the real provider stack from `app/_layout.tsx` (minus fonts/router):
// React Query -> Session -> SafeArea. Every feature screen assumes these exist.
export function AppProviders({
    children,
    client,
}: {
    children: ReactNode;
    client?: QueryClient;
}) {
    return (
        <QueryClientProvider client={client ?? createTestQueryClient()}>
            <SessionProvider>
                <SafeAreaProvider initialMetrics={TEST_METRICS}>
                    {children}
                </SafeAreaProvider>
            </SessionProvider>
        </QueryClientProvider>
    );
}

type ProviderRenderOptions = Omit<RenderOptions, 'wrapper'> & {
    client?: QueryClient;
};

// Drop-in for RNTL's `render` that wraps the UI in the app providers. Re-export
// everything else from RNTL through the test barrel so feature tests import from
// one place.
export function renderWithProviders(
    ui: ReactElement,
    { client, ...options }: ProviderRenderOptions = {},
) {
    return render(ui, {
        wrapper: ({ children }) => (
            <AppProviders client={client}>{children}</AppProviders>
        ),
        ...options,
    });
}

// Same wrapper, for testing query/mutation hooks in isolation.
export function renderHookWithProviders<Result, Props>(
    hook: (props: Props) => Result,
    { client }: { client?: QueryClient } = {},
) {
    return renderHook(hook, {
        wrapper: ({ children }) => (
            <AppProviders client={client}>{children}</AppProviders>
        ),
    });
}
