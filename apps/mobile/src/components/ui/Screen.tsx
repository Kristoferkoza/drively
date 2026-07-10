import { type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';

// Safe-area + branded background wrapper for every screen. The outer View owns
// the bg so it fills under the status bar; SafeAreaView (a third-party component,
// so style not className) only supplies the insets.
export function Screen({
    children,
    scroll = false,
    className,
    edges = ['top', 'bottom'],
}: {
    children: ReactNode;
    scroll?: boolean;
    className?: string;
    edges?: Edge[];
}) {
    return (
        <View className="flex-1 bg-background">
            <SafeAreaView style={{ flex: 1 }} edges={edges}>
                {scroll ? (
                    <ScrollView
                        className="flex-1"
                        contentContainerClassName={cn('grow', className)}
                        keyboardShouldPersistTaps="handled"
                    >
                        {children}
                    </ScrollView>
                ) : (
                    <View className={cn('flex-1', className)}>{children}</View>
                )}
            </SafeAreaView>
        </View>
    );
}
