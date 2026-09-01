import { View } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Parity with web components/brand/SignTile: a square tile referencing the
// "L" plate, a brand carrier next to the screen name, steps and course
// progress.
//
// It does not glow, in either theme. The plate is a flat blue sign, not a lamp
// (DESIGN.md §5, owner 2026-07-27): a dark background needs more brightness,
// not a halo. Web dropped its glow then; this one kept it behind a colour-scheme
// check and so came back through the side door (L26-HYG-05).
const TILE = {
    sm: { box: 'h-10 w-10 rounded-lg', icon: 20 },
    md: { box: 'h-12 w-12 rounded-md', icon: 24 },
    lg: { box: 'h-14 w-14 rounded-md', icon: 28 },
} as const;

// The tile is always the brand's. A failure needs red rather than blue
// (DESIGN.md §5), but no screen asks this component for it: `EmptyState` is
// the only way to get a tile on screen, and the auth screens that announce
// "Link nie zadziałał" say it in the copy and the button instead. A tone this
// component cannot be handed is a promise it does not keep, so when a screen
// needs one it arrives with its call site.

export function SignTile({
    icon: Icon,
    variant = 'soft',
    size = 'md',
    className,
}: {
    icon: LucideIcon;
    variant?: 'solid' | 'soft';
    size?: keyof typeof TILE;
    className?: string;
}) {
    const colors = useThemeColors();

    return (
        <View
            testID="sign-tile"
            className={cn(
                'items-center justify-center',
                TILE[size].box,
                variant === 'solid' ? 'bg-primary' : 'bg-primary/10',
                className,
            )}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <Icon
                size={TILE[size].icon}
                color={
                    variant === 'solid'
                        ? colors['primary-foreground']
                        : colors.info
                }
            />
        </View>
    );
}
