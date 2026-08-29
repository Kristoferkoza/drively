import { ActivityIndicator, View } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';

/**
 * What the app shows before it knows who is looking at it (L26-MOB-B03).
 *
 * Both auth layouts used to `return null` here. On the happy path that is a
 * flash of white nobody notices; when the keystore refuses to answer it is the
 * whole app, permanently, with no text and no button. A spinner costs nothing
 * and turns the same moment into something that visibly ends.
 */
export function SessionLoading() {
    return (
        <View className="flex-1 items-center justify-center gap-3 bg-background p-6">
            <ActivityIndicator />
            <Text className="text-dense text-muted-foreground">
                Sprawdzamy, czy jesteś zalogowany…
            </Text>
        </View>
    );
}

/**
 * The keystore refused, so the app continues as a guest and says so.
 *
 * Not a blocking screen: signing in again is a real way out, and the write may
 * well succeed even when the read did not. The notice exists so the person does
 * not have to guess why they were signed out, and the button is for the case
 * where the failure was transient.
 */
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
