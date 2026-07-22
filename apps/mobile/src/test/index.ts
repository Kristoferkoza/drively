// Single import surface for feature tests. RNTL queries/utilities plus the
// provider-aware render/mocks live here; route tests additionally import
// `renderRouter` from `expo-router/testing-library` directly.
export { screen, fireEvent, waitFor } from '@testing-library/react-native';
export {
    AppProviders,
    createTestQueryClient,
    renderWithProviders,
    renderHookWithProviders,
} from './providers';
export { fakeResponse, mockFetch, mockFetchJson } from './fetch';
export { parseFixture } from './fixtures';
export { buildSchoolPolicy } from './schoolPolicy';
