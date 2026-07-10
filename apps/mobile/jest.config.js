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
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
    },
    transformIgnorePatterns: [
        'node_modules/.pnpm/(?!(jest-)?react-native|@react-native|react-navigation|@react-navigation|expo|@expo|nativewind|@unimodules|unimodules|sentry-expo|native-base)',
    ],
};
