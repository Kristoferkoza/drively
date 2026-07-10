import { Stack } from 'expo-router';

import { useThemeColors } from '@/theme/useThemeColors';

// The Teoria tab owns a stack so its sub-screens (history, quizzes, exam) push
// with a native header and clean /teoria/... paths. Header theming mirrors the
// (app) stack; the hub (index) hides the header and renders its own <Screen>.
export default function TheoryLayout() {
    const colors = useThemeColors();
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.foreground,
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.background },
            }}
        />
    );
}
