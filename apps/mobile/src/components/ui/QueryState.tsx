import { type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button } from './Button';
import { SkeletonDetail, SkeletonList } from './Skeleton';
import { Text } from './Text';

// The loading -> error(+retry) -> content gate every data screen repeats. Renders
// a spinner while loading, a destructive message + retry on error, otherwise the
// children (which own the empty/data rendering, e.g. a FlatList with its own
// ListEmptyComponent). ponytail: one shared shape for the three shared states;
// screens with extra states (no-school, calendar-unavailable) still branch
// themselves inside children.
export function QueryState({
    isLoading,
    isError,
    onRetry,
    errorText = 'Nie udało się wczytać danych.',
    secondaryAction,
    skeleton,
    loadingLabel = 'Wczytuję dane',
    children,
}: {
    isLoading: boolean;
    isError: boolean;
    onRetry?: () => void;
    errorText?: string;
    /**
     * A way out of the error state that does not depend on `onRetry`
     * succeeding. A screen reached by a deep link or notification can be the
     * root of the navigation stack, so it has no back arrow; if the resource
     * genuinely does not exist, retrying never succeeds and the only way out
     * left the whole app (QA-MOBILE-029). Pass this only from a screen that
     * can be a stack root.
     */
    secondaryAction?: { label: string; onPress: () => void };
    /**
     * What to show while waiting. `'list'` and `'detail'` are the two shapes most
     * screens land on; omit it and the spinner stays, so no screen changes until
     * somebody looks at it and decides which shape it is.
     */
    skeleton?: 'list' | 'detail';
    /** Read instead of the placeholder blocks, which are hidden from the reader. */
    loadingLabel?: string;
    children: ReactNode;
}) {
    if (isLoading) {
        if (skeleton) {
            return (
                <View
                    accessibilityRole="progressbar"
                    accessibilityLabel={loadingLabel}
                    className="py-2"
                >
                    {skeleton === 'list' ? (
                        <SkeletonList />
                    ) : (
                        <SkeletonDetail />
                    )}
                </View>
            );
        }

        return (
            <View
                className="items-center py-10"
                accessibilityRole="progressbar"
                accessibilityLabel={loadingLabel}
            >
                <ActivityIndicator />
            </View>
        );
    }

    if (isError) {
        return (
            <View className="gap-3">
                <Text className="text-destructive">{errorText}</Text>
                {onRetry && (
                    <Button variant="outline" size="sm" onPress={onRetry}>
                        Spróbuj ponownie
                    </Button>
                )}
                {secondaryAction && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onPress={secondaryAction.onPress}
                    >
                        {secondaryAction.label}
                    </Button>
                )}
            </View>
        );
    }

    return <>{children}</>;
}
