// Jest setup for the Expo app. `jest-expo` provides the RN/Expo transform,
// module map, and globals; we only add the `@/*` path alias (Metro resolves it
// from tsconfig, but Jest runs on Babel and needs it mapped explicitly) and a
// transformIgnorePatterns that transpiles the RN/Expo/NativeWind ESM instead of
// choking on `import`.
//
// pnpm stores real files under `node_modules/.pnpm/<pkg>@<ver>/node_modules/...`
// and Jest matches the resolved real path, so the anchor is `.pnpm/` and the
// allowlist entries are the folder-name prefixes as pnpm writes them (scoped
// `/` becomes `+`, e.g. `@expo-google-fonts+manrope`, so the `@expo` prefix
// covers it). Unscoped prefixes like `react-native` also cover `react-native-*`.
module.exports = {
    preset: 'jest-expo',
    globalSetup: '<rootDir>/jest.globalSetup.js',
    setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
    },
    // jest-expo's babel transform only matches `.[jt]sx?`, so ESM-only deps that
    // ship `.mjs` (e.g. lucide-react-native) reach the runtime untranspiled and
    // throw on `export`. Route `.mjs` through babel-jest too (uses babel.config.js).
    transform: {
        '^.+\\.mjs$': 'babel-jest',
    },
    transformIgnorePatterns: [
        'node_modules/.pnpm/(?!(jest-)?react-native|@react-native|react-navigation|@react-navigation|expo|@expo|nativewind|lucide-react-native|@unimodules|unimodules|sentry-expo|native-base)',
    ],
};
