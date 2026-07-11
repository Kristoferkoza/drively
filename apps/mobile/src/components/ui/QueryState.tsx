import { type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button } from './Button';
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
    children,
}: {
    isLoading: boolean;
    isError: boolean;
    onRetry?: () => void;
    errorText?: string;
    children: ReactNode;
}) {
    if (isLoading) {
        return (
            <View className="items-center py-10">
                <ActivityIndicator />
            </View>
        );
    }

    if (isError) {
        return (
            <View className="gap-3">
                <Text className="text-destructive">{errorText}</Text>
                {onRetry ? (
                    <Button variant="outline" size="sm" onPress={onRetry}>
                        Spróbuj ponownie
                    </Button>
                ) : null}
            </View>
        );
    }

    return <>{children}</>;
}
