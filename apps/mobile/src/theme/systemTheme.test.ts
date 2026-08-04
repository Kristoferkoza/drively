import appConfig from '../../app.json';
import packageJson from '../../package.json';

// L26-HYG-12. Following the system theme on Android needs two things that live
// nowhere near each other and neither of which any TypeScript file imports:
// `userInterfaceStyle: automatic` in the Expo config, and `expo-system-ui` as a
// dependency. Android ignores the config property without the package.
//
// That makes the dependency invisible to every tool that reasons about imports.
// Knip reports it as unused, and the mobile knip backlog (L26-HYG-09) is an open
// queue row, so "remove the unused dependency" is a change somebody will
// plausibly make. It would break dark mode on every Android device and no test,
// type or lint would notice: the app would simply stay light.
//
// Verified on a device 2026-08-04 (Pixel 7, Android 15): the theme follows
// `cmd uimode night yes/no` live, without restarting the app.

describe('system theme configuration', () => {
    it('asks Expo to follow the system theme', () => {
        expect(appConfig.expo.userInterfaceStyle).toBe('automatic');
    });

    it('keeps expo-system-ui, without which Android ignores that setting', () => {
        expect(packageJson.dependencies['expo-system-ui']).toBeDefined();
    });

    it('tells knip the dependency is load-bearing, not dead', () => {
        // The package has no import site, so knip can only be told, never shown.
        const knipConfig = require('../../knip.json');
        expect(knipConfig.ignoreDependencies).toContain('expo-system-ui');
    });
});
