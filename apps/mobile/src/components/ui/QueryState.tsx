import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from './Button';
import { SkeletonDetail, SkeletonList } from './Skeleton';
import { Spinner } from './Spinner';
import { Text } from './Text';

// The loading -> error(+retry) -> content gate every data screen repeats. The
// children own the empty and data rendering.
// ponytail: one shared shape for the three shared states; a screen with extra
// states (no-school, calendar-unavailable) still branches inside children.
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
    // A way out of the error state that does not depend on `onRetry` succeeding:
    // a screen opened from a deep link can be the stack root with no back arrow,
    // so a resource that genuinely does not exist would trap the reader. Pass it
    // only from a screen that can be a stack root.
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

        return <Spinner label={loadingLabel} />;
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
