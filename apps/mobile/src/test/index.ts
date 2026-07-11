// Single import surface for feature tests. RNTL queries/utilities plus the
// provider-aware render live here; route tests additionally import
// `renderRouter` from `expo-router/testing-library` directly.
export { screen, fireEvent, waitFor } from '@testing-library/react-native';
export {
    AppProviders,
    createTestQueryClient,
    renderWithProviders,
} from './providers';
