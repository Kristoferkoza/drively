import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Safe-area + branded background wrapper for every screen. The outer View owns
// the bg so it fills under the status bar; SafeAreaView (a third-party component,
// so style not className) only supplies the insets.
export function Screen({
    children,
    scroll = false,
    className,
    edges = ['top', 'bottom'],
    onRefresh,
}: {
    children: ReactNode;
    scroll?: boolean;
    className?: string;
    edges?: Edge[];
    /**
     * Pull to refresh. Pass a query's `refetch`; the spinner is shown until it
     * settles, so a failed refresh stops spinning instead of hanging.
     *
     * Only meaningful with `scroll`. This is the gesture people try first on a
     * list that looks stale, and until now nothing happened when they did.
     */
    onRefresh?: () => Promise<unknown>;
}) {
    const colors = useThemeColors();
    const [refreshing, setRefreshing] = useState(false);

    return (
        <View className="flex-1 bg-background">
            <SafeAreaView style={{ flex: 1 }} edges={edges}>
                {scroll ? (
                    <ScrollView
                        className="flex-1"
                        contentContainerClassName={cn('grow', className)}
                        keyboardShouldPersistTaps="handled"
                        refreshControl={
                            // A real RefreshControl element, never a component
                            // that renders one. On Android ScrollView clones
                            // what it is given here and passes the scrolled
                            // content as that element's children, so a wrapper
                            // which ignores `children` drops the whole screen:
                            // no error, no warning, nothing on screen.
                            onRefresh ? (
                                <RefreshControl
                                    refreshing={refreshing}
                                    // RefreshControl takes raw colours, not classNames.
                                    tintColor={colors.primary}
                                    colors={[colors.primary]}
                                    progressBackgroundColor={colors.card}
                                    onRefresh={() => {
                                        setRefreshing(true);
                                        // `finally`, not `then`: a refresh that
                                        // fails still has to stop spinning, and
                                        // the query's own error state reports
                                        // the failure.
                                        void onRefresh().finally(() =>
                                            setRefreshing(false),
                                        );
                                    }}
                                />
                            ) : undefined
                        }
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
