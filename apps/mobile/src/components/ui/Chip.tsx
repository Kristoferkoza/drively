import { Pressable } from 'react-native';

import { cn } from '@/lib/cn';

import { Text } from './Text';

/**
 * A selectable pill: the filter-row idiom this app had written by hand on
 * thirteen screens.
 *
 * The height is the reason the component exists. `DESIGN.md` sets a 44 px floor
 * under every touch target and every one of the thirteen copies sat below it,
 * measured on a device rather than read off the class names. Below the floor a
 * thumb reaching for one pill lands on its neighbour, which on a filter row
 * silently changes what the user is looking at.
 *
 * **The floor is written `min-h-[44px]`, never `min-h-11`, and that is not a
 * style preference.** On native NativeWind resolves `rem` against a root size of
 * 14, not the browser's 16, so the spacing-scale class `min-h-11` (2.75rem)
 * comes out as 38.5 dp. Six copies used it and read as compliant while missing
 * the floor by five and a half points; `uiautomator` measured 101 px at 420 dpi,
 * which is 2.75 x 14 exactly. An arbitrary value carries pixels through
 * untouched, so it is the only spelling that means what it says.
 *
 * Selection is carried by border and fill, never by font weight. Several copies
 * switched the label from regular to bold on selection, and a bolder label is a
 * wider label: inside a horizontal scroller that shifts every chip after it at
 * the moment the finger is still on the glass.
 *
 * The unselected chip has no fill, only an edge, which is the rule `DESIGN.md`
 * states for the "Tablica" identity: meaning rides on the border and the shape,
 * not on a wash of background colour. `active:bg-muted` is press feedback, not
 * decoration, so it stays.
 */
export function Chip({
    label,
    selected,
    onPress,
    accessibilityLabel,
    disabled = false,
    className,
}: {
    label: string;
    selected: boolean;
    onPress: () => void;
    /** Defaults to the visible label; pass one when the pill shows a short code. */
    accessibilityLabel?: string;
    disabled?: boolean;
    /** For layout only, e.g. `flex-1` when a row divides the width evenly. */
    className?: string;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={accessibilityLabel ?? label}
            disabled={disabled}
            onPress={onPress}
            className={cn(
                'min-h-[44px] justify-center rounded-full border px-4',
                selected
                    ? 'border-primary bg-primary'
                    : 'border-border active:bg-muted',
                disabled && 'opacity-40',
                className,
            )}
        >
            {/* One line, shrinking to fit rather than wrapping. Chips sit in
                rows where a wrapped label drags the whole row taller and
                breaks the alignment the row is for; three of them sharing a
                phone's width is enough for the longest label to do that. */}
            <Text
                weight="bold"
                numberOfLines={1}
                adjustsFontSizeToFit
                className={cn(
                    'text-center text-dense',
                    selected ? 'text-primary-foreground' : 'text-foreground',
                )}
            >
                {label}
            </Text>
        </Pressable>
    );
}
