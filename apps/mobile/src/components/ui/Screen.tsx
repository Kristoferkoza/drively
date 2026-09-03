import { useState, type ComponentProps, type ReactNode } from 'react';
import { RefreshControl, View } from 'react-native';

import Animated from 'react-native-reanimated';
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
    onScroll,
    scrollEventThrottle,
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
    /**
     * For a screen driving its own header off scroll position
     * (L26-MDS-07's "duży tytuł reagujący na przewijanie"): pass the handler
     * from Reanimated's `useAnimatedScrollHandler`. The underlying scroller is
     * already `Animated.ScrollView`, which behaves identically to a plain
     * `ScrollView` when this is left unset, so every other screen is
     * unaffected.
     */
    onScroll?: ComponentProps<typeof Animated.ScrollView>['onScroll'];
    scrollEventThrottle?: number;
}) {
    const colors = useThemeColors();
    const [refreshing, setRefreshing] = useState(false);

    return (
        <View className="flex-1 bg-background">
            <SafeAreaView style={{ flex: 1 }} edges={edges}>
                {scroll ? (
                    <Animated.ScrollView
                        className="flex-1"
                        contentContainerClassName={cn('grow', className)}
                        keyboardShouldPersistTaps="handled"
                        onScroll={onScroll}
                        scrollEventThrottle={scrollEventThrottle}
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
                    </Animated.ScrollView>
                ) : (
                    <View className={cn('flex-1', className)}>{children}</View>
                )}
            </SafeAreaView>
        </View>
    );
}
