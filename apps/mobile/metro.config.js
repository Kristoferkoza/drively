// Expo's default Metro config already has built-in monorepo (pnpm) support,
// so no manual watchFolders / nodeModulesPaths are needed here.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// `react` always resolves from this app: the font packages declare no dependency on it,
// reach pnpm's hoisted copy instead, and two Reacts null every hook in Expo Go.
const appPackage = path.join(__dirname, 'package.json');
config.resolver.resolveRequest = (context, moduleName, platform) =>
    moduleName === 'react' || moduleName.startsWith('react/')
        ? context.resolveRequest(
              { ...context, originModulePath: appPackage },
              moduleName,
              platform,
          )
        : context.resolveRequest(context, moduleName, platform);

module.exports = withNativeWind(config, { input: './global.css' });
