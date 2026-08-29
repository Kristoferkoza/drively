import { type ViewStyle } from 'react-native';

import { useColorScheme } from 'nativewind';

import tokens from './tokens.json';

export type ElevationLevel = 'flat' | 'raised' | 'overlay';

// Two mechanisms behind one name. In light a shadow reads as depth; in dark it
// does not exist visually (black on near-black), so the surface lightens
// instead. Callers ask for a level and never learn which mechanism ran.
//
// Verified on a device rather than assumed: RN 0.81 renders `boxShadow` on
// Android, including multi-layer, so no native module is needed. Note that a
// Tailwind `shadow-*` class still will not work: react-native-css-interop drops
// multi-layer shadows and maps `spread` onto `shadowRadius`, so elevation has
// to travel through `style`.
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
