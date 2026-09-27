// Global test setup (jest `setupFilesAfterEnv`). In-memory SecureStore: token round-trips
// work without the native keystore; the `mock` prefix satisfies jest's hoist guard.
import { configure } from '@testing-library/react-native';

// A wider findBy/waitFor window for CPU-starved runners, where the multi-hop settle can
// pass 1000 ms; it resolves the instant the element appears, so passing tests pay nothing.
configure({ asyncUtilTimeout: 5000 });

const mockSecureStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn(
        async (key: string) => mockSecureStore.get(key) ?? null,
    ),
    setItemAsync: jest.fn(async (key: string, value: string) => {
        mockSecureStore.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
        mockSecureStore.delete(key);
    }),
}));

// Reset shared state between tests so tokens/mocks never leak across files.
// Tests seed the fake keystore through `saveTokens()` (or the mocked
// SecureStore) and read it back like production code.
afterEach(() => {
    mockSecureStore.clear();
    jest.clearAllMocks();
});
