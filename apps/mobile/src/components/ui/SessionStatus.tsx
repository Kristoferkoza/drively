import { ActivityIndicator, View } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';

// Shown before the app knows who is looking at it. Rendering nothing here is a
// flash of white on the happy path, and the whole app permanently when the
// keystore refuses to answer.
export function SessionLoading() {
    return (
        <View
            accessibilityRole="progressbar"
            className="flex-1 items-center justify-center gap-3 bg-background p-6"
        >
            <ActivityIndicator />
            <Text className="text-dense text-muted-foreground">
                Sprawdzamy, czy jesteś zalogowany…
            </Text>
        </View>
    );
}

// Not blocking: the write may succeed where the read did not, so signing in
// again is a real way out and the person is told why they were signed out.
export function SessionStorageNotice({ onRetry }: { onRetry: () => void }) {
    return (
        <View className="gap-2 border-b border-border bg-muted p-4">
            <Text className="text-dense">
                Nie udało się odczytać zapisanego logowania z pamięci
                urządzenia. Możesz zalogować się ponownie.
            </Text>
            <Button variant="secondary" size="sm" onPress={onRetry}>
                Spróbuj odczytać ponownie
            </Button>
        </View>
    );
}
