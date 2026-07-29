import { Alert, View } from 'react-native';

import { Badge, Button, Card, Text } from '@/components/ui';
import { formatDayHeader } from '@/lib/date';

import { type AvailabilityException } from './api';

/**
 * One override, with its removal.
 *
 * Time off and extra hours read differently on purpose: the same row shape with
 * the same colour would leave the instructor checking the small print to find
 * out whether they just blocked a Tuesday or opened it.
 */
export function ExceptionRow({
    exception,
    removable,
    busy,
    onRemove,
}: {
    exception: AvailabilityException;
    removable: boolean;
    busy: boolean;
    onRemove: () => void;
}) {
    return (
        <Card className="gap-2">
            <View className="flex-row items-center justify-between gap-2">
                <Text weight="bold" className="flex-1">
                    {formatDayHeader(exception.date)}
                </Text>
                <Badge
                    variant={exception.isAvailable ? 'success' : 'destructive'}
                >
                    {exception.isAvailable
                        ? 'Dodatkowo dostępny'
                        : 'Niedostępny'}
                </Badge>
            </View>

            <Text className="text-sm text-muted-foreground">
                {`${exception.from}–${exception.to}`}
            </Text>

            {exception.note ? (
                <Text className="text-sm">{exception.note}</Text>
            ) : null}

            {removable ? (
                <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onPress={() =>
                        Alert.alert(
                            'Usunąć wpis?',
                            exception.isAvailable
                                ? 'Ten dodatkowy termin zniknie z grafiku. Jeśli ktoś zdążył się na niego umówić, jazda zostaje — usuwasz tylko wolne okienko.'
                                : 'Ten dzień wróci do Twojej zwykłej dostępności i znowu będzie można się na niego umawiać.',
                            [
                                { text: 'Wróć', style: 'cancel' },
                                {
                                    text: 'Usuwam',
                                    style: 'destructive',
                                    onPress: onRemove,
                                },
                            ],
                        )
                    }
                >
                    Usuń
                </Button>
            ) : null}
        </Card>
    );
}
