import { type ViewStyle } from 'react-native';

import { useColorScheme } from 'nativewind';

import tokens from './tokens.json';

export type ElevationLevel = 'flat' | 'raised' | 'overlay';

// Two mechanisms behind one name: in light a shadow reads as depth, in dark it is
// invisible, so the surface lightens instead. A Tailwind `shadow-*` class will not
// work, because react-native-css-interop drops multi-layer shadows.
const SHADOW: Record<ElevationLevel, string | undefined> = {
    flat: undefined,
    raised: '0 4px 12px rgba(15, 35, 60, 0.10)',
    overlay: '0 12px 32px rgba(8, 18, 33, 0.24)',
};

export function useElevation(level: ElevationLevel): ViewStyle {
    const { colorScheme } = useColorScheme();

    if (level === 'flat') return {};

    if (colorScheme === 'dark') {
        return {
            backgroundColor:
                level === 'overlay'
                    ? tokens.colorsDark.surface
                    : tokens.colorsDark['surface-raised'],
        };
    }

    return { boxShadow: SHADOW[level] } as ViewStyle;
}
