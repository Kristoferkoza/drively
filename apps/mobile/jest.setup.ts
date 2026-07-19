// Global test setup (registered via jest.config `setupFilesAfterEnv`), so it
// runs once the test framework and `@testing-library/react-native` matchers are
// installed, before each test file.
//
// In-memory SecureStore: token round-trips (get/save/clear) work without the
// native keystore. The `mock` name prefix is required by jest's hoist guard so
// the factory may close over it.
import { configure } from '@testing-library/react-native';

// findBy/waitFor default to a 1000ms poll window. On CPU-constrained CI runners
// the legitimate multi-hop async settle (React Query fetch + SecureStore read +
// the ActiveSchoolProvider effect cascade) can exceed it, flaking SchoolSwitcher
// even though the component settles correctly (12/12 locally). Widen the window:
// findBy still resolves the instant the element appears, so passing tests get no
// extra delay - this only gives a correct-but-CPU-starved settle more headroom.
// It is not a sleep and hides no logic race; the deeper reduction is the
// deferred set-state-in-effect cleanup in ActiveSchoolProvider.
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
