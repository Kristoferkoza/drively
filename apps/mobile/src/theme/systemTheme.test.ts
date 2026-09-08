import appConfig from '../../app.config';
import packageJson from '../../package.json';

// Following the system theme on Android needs two things no TypeScript file
// imports: `userInterfaceStyle: automatic` in the Expo config and
// `expo-system-ui` as a dependency, which Android ignores the property without.
// Knip therefore reports the package as unused, so removing it is a plausible
// change that would break dark mode with no test, type or lint noticing.

describe('system theme configuration', () => {
    it('asks Expo to follow the system theme', () => {
        expect(appConfig.userInterfaceStyle).toBe('automatic');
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
