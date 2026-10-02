import { Alert, Pressable, View } from 'react-native';

import { Trash2 } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDayHeader } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { type AvailabilityException } from './api';

// The panel's own two words, so the phone does not name the same state differently
// from the desk. Nouns rather than adjectives: an adjective would carry a gender,
// and half the instructors reading it do not match it.
export const KIND_UNAVAILABLE = 'Niedostępność';

export const KIND_EXTRA = 'Dodatkowy termin';

export function kindLabel(isAvailable: boolean): string {
    return isAvailable ? KIND_EXTRA : KIND_UNAVAILABLE;
}

function confirmRemove(
    exception: AvailabilityException,
    onConfirm: () => void,
) {
    Alert.alert(
        'Usunąć wpis?',
        exception.isAvailable
            ? 'Ten dodatkowy termin zniknie z grafiku. Jeśli ktoś zdążył się na niego umówić, jazda zostaje, usuwasz tylko wolne okienko.'
            : 'Ten dzień wróci do Twojej zwykłej dostępności i znowu będzie można się na niego umawiać.',
        [
            { text: 'Wróć', style: 'cancel' },
            { text: 'Usuwam', style: 'destructive', onPress: onConfirm },
        ],
    );
}

// The ordinary sign is left unmarked and says what it is in words; the rare one
// gets the marker stripe. Colour never carries it alone. Removal is the row's only
// verb, so the whole band is the target.
export function ExceptionRow({
    exception,
    last,
    busy = false,
    onRemove,
}: {
    exception: AvailabilityException;
    last: boolean;
    busy?: boolean;
    /** Omitted for a past entry, which the backend will not delete anyway. */
    onRemove?: () => void;
}) {
    const colors = useThemeColors();
    const extra = exception.isAvailable;
    const day = formatDayHeader(exception.date);
    // Said once, in full, and as words rather than as a range punctuated by a
    // dash a screen reader would swallow.
    const spoken = [
        day,
        kindLabel(extra),
        `od ${exception.from} do ${exception.to}`,
        exception.note,
    ]
        .filter(Boolean)
        .join('. ');

    const content = (
        <>
            {/* No stripe: the marker belongs to the one card naming the screen's object (DESIGN.md §5),
                and the kind is said in a word. */}
            <View className="flex-1 gap-0.5">
                <Text weight="bold" className="text-dense">
                    {day}
                </Text>
                <Text
                    className={cn(
                        'text-caption',
                        extra ? 'text-info' : 'text-muted-foreground',
                    )}
                >
                    {kindLabel(extra)}
                </Text>
                {exception.note ? (
                    <Text className="text-caption text-muted-foreground">
                        {exception.note}
                    </Text>
                ) : null}
            </View>
            <Text
                className="text-dense"
                // Hours are scanned down a column, not read (DESIGN.md §5).
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {`${exception.from}-${exception.to}`}
            </Text>
            {onRemove && (
                <Trash2 size={18} color={colors['muted-foreground']} />
            )}
        </>
    );

    const rowClassName = cn(
        'min-h-[44px] flex-row items-center gap-3 px-5 py-3',
        // `Group` draws the closing rule, so the last row must not draw a
        // second one on top of it.
        !last && 'border-b border-border',
    );

    if (!onRemove) {
        return (
            <View
                accessible
                accessibilityLabel={spoken}
                className={rowClassName}
            >
                {content}
            </View>
        );
    }

    return (
        <Pressable
            accessible
            accessibilityRole="button"
            accessibilityLabel={spoken}
            accessibilityHint="Usuwa ten wyjątek z grafiku"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => confirmRemove(exception, onRemove)}
            className={cn(rowClassName, 'active:bg-muted')}
        >
            {content}
        </Pressable>
    );
}
