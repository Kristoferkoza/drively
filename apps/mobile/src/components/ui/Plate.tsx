import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { Heading } from './Text';

/**
 * The app's one identity mark: the sign a training car carries on its roof,
 * with whatever short fact the screen is about written on it (DESIGN.md §5).
 *
 * Two tones, because the plate has to work on both surfaces it appears on:
 * `onBrand` for the blue header gradient (a white plate with a blue sign), and
 * `brand` for an ordinary background (a blue plate with a white sign), which is
 * the login screen's logo.
 *
 * Never an initial. A letter that stands for nothing invites the reader to work
 * out what it means, and the owner rejected that three times: it carries a
 * licence category, or the trade's own "L", or it is not there.
 */
export function Plate({
    sign,
    tone = 'onBrand',
    size = 'md',
    className,
}: {
    sign: string;
    tone?: 'onBrand' | 'brand';
    size?: 'md' | 'lg';
    className?: string;
}) {
    return (
        <View
            testID="plate"
            // Decoration: whatever the plate says, the text beside it says in
            // full, so a screen reader announcing a lone letter adds noise.
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className={cn(
                // Square at one character, wider when the fact is wider: a
                // licence category can be "AM" or "C+E", and clipping it would
                // name a different licence. `self-start` because a plate in a
                // column would otherwise stretch to the full width and read as
                // a banner rather than as a sign.
                'items-center justify-center self-start rounded-sm px-2',
                size === 'lg' ? 'h-16 min-w-[64px]' : 'h-11 min-w-[44px]',
                tone === 'onBrand' ? 'bg-primary-foreground' : 'bg-primary',
                className,
            )}
        >
            <Heading
                className={cn(
                    size === 'lg' ? 'text-display' : 'text-title',
                    tone === 'onBrand'
                        ? 'text-primary'
                        : 'text-primary-foreground',
                )}
            >
                {sign}
            </Heading>
        </View>
    );
}
