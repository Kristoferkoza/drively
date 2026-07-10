import {
    createContext,
    useContext,
    useLayoutEffect,
    useState,
    type ReactNode,
} from 'react';

import { useColorScheme } from 'nativewind';

import {
    getStoredThemePreference,
    storeThemePreference,
    type ThemePreference,
} from './themePreference';

type ThemeContextValue = {
    preference: ThemePreference;
    setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

// Owns the persisted theme choice and pushes it into NativeWind. We keep our
// own `preference` state because NativeWind's colorScheme collapses 'system'
// into the resolved light/dark once applied, so it can't tell us which of the
// three the user picked.
export function ThemeProvider({ children }: { children: ReactNode }) {
    const { setColorScheme } = useColorScheme();
    const [preference, setPreferenceState] = useState<ThemePreference>(
        getStoredThemePreference,
    );

    // useLayoutEffect (not useEffect) applies before paint so a stored
    // light/dark pin doesn't flash the OS scheme on launch.
    useLayoutEffect(() => {
        setColorScheme(preference);
    }, [preference, setColorScheme]);

    const setPreference = (next: ThemePreference) => {
        setPreferenceState(next);
        storeThemePreference(next);
    };

    return (
        <ThemeContext.Provider value={{ preference, setPreference }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useThemePreference(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useThemePreference must be used within ThemeProvider');
    }
    return ctx;
}
