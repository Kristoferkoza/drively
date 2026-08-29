import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from './Text';

// Label + optional error wrapper for a form control (mirrors the web Field).
// Wraps arbitrary children so it works for inputs today and select/date sheets later.
export function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <View className="gap-1.5">
            <Text weight="bold" className="text-dense text-muted-foreground">
                {label}
            </Text>
            {children}
            {error && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}
        </View>
    );
}
