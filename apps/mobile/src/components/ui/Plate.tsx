import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { Heading } from './Text';

// The app's one identity mark: the sign a training car carries on its roof. Two
// tones because it appears on the blue header and on an ordinary background. Never
// an initial: it carries a licence category or the trade's own letter, or nothing.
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
                // Square at one character, wider when the fact is wider: a licence
                // category can be three glyphs, and clipping it would name another.
                // `self-start`, or a plate in a column reads as a banner.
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
