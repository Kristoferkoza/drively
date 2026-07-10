import { useColorScheme } from 'nativewind';

import tokens from './tokens.json';

export type ThemeColors = typeof tokens.colors;

// Raw hex for props that can't take a className (icon `color`, ActivityIndicator,
// placeholderTextColor, inline style, navigator options). className colors swap
// via the CSS variables in global.css; these swap here off the active scheme.
export function useThemeColors(): ThemeColors {
    const { colorScheme } = useColorScheme();
    return colorScheme === 'dark' ? tokens.colorsDark : tokens.colors;
}
