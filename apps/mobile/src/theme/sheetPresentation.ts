// Shared `Stack.Screen` options for a route that fits in roughly half the
// screen. `formSheet` is a real native sheet on both platforms, verified on an
// Android emulator because react-native-screens' own docs contradict themselves
// about Android. `[0.5]` rather than `'fitToContents'`: the shared `Screen`
// primitive is built on `flex: 1`, and `fitToContents` rendered an empty sheet.
export const SHEET_PRESENTATION = {
    presentation: 'formSheet' as const,
    sheetAllowedDetents: [0.5] as number[],
    sheetCornerRadius: 24,
    sheetGrabberVisible: true,
};
