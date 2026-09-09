// `formSheet` is a real native sheet on both platforms, verified on an Android
// emulator because react-native-screens' own docs contradict themselves. `[0.5]`
// rather than `fitToContents`, which rendered an empty sheet over `flex: 1`.
export const SHEET_PRESENTATION = {
    presentation: 'formSheet' as const,
    sheetAllowedDetents: [0.5] as number[],
    sheetCornerRadius: 24,
    sheetGrabberVisible: true,
};
