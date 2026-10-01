import { join } from 'node:path';

// The real config with Expo's and NativeWind's wrappers stubbed, so the test reads
// the one rule this file adds: every `react` import resolves from the app's copy.
jest.mock('expo/metro-config', () => ({
    getDefaultConfig: () => ({ resolver: {} }),
}));
jest.mock('nativewind/metro', () => ({
    withNativeWind: (config: unknown) => config,
}));

type Context = { originModulePath: string; resolveRequest: jest.Mock };

const { resolver } = jest.requireActual<{
    resolver: {
        resolveRequest: (
            context: Context,
            name: string,
            platform: string,
        ) => unknown;
    };
}>('../metro.config');

const appPackage = join(__dirname, '..', 'package.json');
// A font package resolves `react` from its own folder, which pnpm hoists elsewhere.
const fontModule = join(
    __dirname,
    '..',
    '..',
    '..',
    'node_modules/.pnpm/@expo-google-fonts+manrope@0.4.1/node_modules/@expo-google-fonts/manrope/index.js',
);

const resolveFrom = (moduleName: string) => {
    const resolveRequest = jest.fn();
    resolver.resolveRequest(
        { originModulePath: fontModule, resolveRequest },
        moduleName,
        'android',
    );
    return resolveRequest.mock.calls[0] as [Context, string, string];
};

describe('metro config', () => {
    it('resolves react for a font package from the app, not the hoisted copy', () => {
        const [context, name] = resolveFrom('react');

        expect(context.originModulePath).toBe(appPackage);
        expect(name).toBe('react');
    });

    it('pins the react subpaths the JSX transform imports too', () => {
        expect(resolveFrom('react/jsx-runtime')[0].originModulePath).toBe(
            appPackage,
        );
    });

    it('leaves every other import resolved from where it is written', () => {
        expect(resolveFrom('react-native')[0].originModulePath).toBe(
            fontModule,
        );
    });
});
