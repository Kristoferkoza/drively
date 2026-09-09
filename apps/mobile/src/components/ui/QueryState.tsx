import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from './Button';
import { SkeletonDetail, SkeletonList } from './Skeleton';
import { Spinner } from './Spinner';
import { Text } from './Text';

// The loading, error and content gate every data screen repeats.
// ponytail: one shared shape for the three shared states; a screen with extra
// states still branches inside children.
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
    // A way out that does not depend on `onRetry` succeeding: a screen opened from
    // a deep link can be the stack root, so a resource that does not exist would
    // trap the reader. Pass it only from a screen that can be a stack root.
    secondaryAction?: { label: string; onPress: () => void };
    /** Omit it and the spinner stays, so no screen changes until somebody picks its shape. */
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
