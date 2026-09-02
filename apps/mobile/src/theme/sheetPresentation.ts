/**
 * Shared `Stack.Screen` options for a route that fits in roughly half the
 * screen and has no reason to claim the whole one (L26-MDS-07 checklist item
 * names this size directly: "mieści się w połowie ekranu").
 *
 * `formSheet` is a real native sheet on both platforms here, not a fallback
 * modal: verified on an Android emulator in the design system's Phase 0
 * probe (`react-native-screens`' own type docs are self-contradictory about
 * Android support, which is why that was checked directly rather than taken
 * on faith). The one gap the probe found, `sheetGrabberVisible` drawing no
 * handle on Android, is cosmetic; the sheet itself works.
 *
 * `[0.5]` rather than `'fitToContents'`: the shared `Screen` primitive is
 * built entirely on `flex: 1` (fill the available space), the opposite of
 * what `fitToContents` needs (a view that reports its own natural height).
 * Tried on the emulator first: `fitToContents` produced a sheet with no
 * visible content, just the dimming scrim, exactly this mismatch. A fixed
 * fraction sidesteps it, and it is what the checklist item asks for anyway.
 * Expo Router's own type for this prop (narrower than
 * `react-native-screens`' own, which also allows the `'medium'` preset) only
 * accepts a number array or `'fitToContents'`, hence the fraction instead of
 * the named preset.
 */
export const SHEET_PRESENTATION = {
    presentation: 'formSheet' as const,
    sheetAllowedDetents: [0.5] as number[],
    sheetCornerRadius: 24,
    sheetGrabberVisible: true,
};
