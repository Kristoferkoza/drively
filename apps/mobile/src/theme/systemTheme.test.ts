import appConfig from '../../app.config';
import packageJson from '../../package.json';

// Following the system theme on Android needs `userInterfaceStyle: automatic` and
// `expo-system-ui`, which no TypeScript file imports. Knip reports the package as
// unused, so removing it would break dark mode with nothing noticing.

describe('system theme configuration', () => {
    it('asks Expo to follow the system theme', () => {
        expect(appConfig.userInterfaceStyle).toBe('automatic');
    });

    it('keeps expo-system-ui, without which Android ignores that setting', () => {
        expect(packageJson.dependencies['expo-system-ui']).toBeDefined();
    });

    it('tells knip the dependency is load-bearing, not dead', () => {
        // The package has no import site, so knip can only be told, never shown.
        const knipConfig = require('../../knip.json') as {
            ignoreDependencies: string[];
        };
        expect(knipConfig.ignoreDependencies).toContain('expo-system-ui');
    });
});
