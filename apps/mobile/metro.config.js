// Expo's default Metro config already has built-in monorepo (pnpm) support,
// so no manual watchFolders / nodeModulesPaths are needed here.
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './global.css' });
