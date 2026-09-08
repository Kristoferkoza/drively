import { View } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Parity with web components/brand/SignTile: a square tile referencing the "L"
// plate. It does not glow, in either theme (DESIGN.md section 5): a dark
// background needs more brightness, not a halo. Web dropped its glow while this
// one kept it behind a colour-scheme check, which is how it came back once.
const TILE = {
    sm: { box: 'h-10 w-10 rounded-lg', icon: 20 },
    md: { box: 'h-12 w-12 rounded-md', icon: 24 },
    lg: { box: 'h-14 w-14 rounded-md', icon: 28 },
} as const;

// The tile is always the brand's. `EmptyState` is the only way to get one on
// screen and no screen asks it for a failure tone, so a tone this component
// cannot be handed would be a promise it does not keep.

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
