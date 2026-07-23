import { View } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Parytet web components/brand/SignTile: kwadratowy kafel nawiązujący do
// tablicy „L" — nośnik marki przy nazwie ekranu, krokach i postępie kursu.
// Wariant solid świeci w dark (tablica jest po zmroku podświetlana, nie
// przygaszona) — statyczny boxShadow z tokenu `marker`, zero animacji.
const TILE = {
    sm: { box: 'h-10 w-10 rounded-lg', icon: 20 },
    md: { box: 'h-12 w-12 rounded-xl', icon: 24 },
    lg: { box: 'h-14 w-14 rounded-xl', icon: 28 },
} as const;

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
    const { colorScheme } = useColorScheme();
    const glow =
        variant === 'solid' && colorScheme === 'dark'
            ? // 0x73 ≈ 45% — ta sama poświata co web --accent-glow
              { boxShadow: `0 0 16px 2px ${colors.marker}73` }
            : undefined;

    return (
        <View
            testID="sign-tile"
            className={cn(
                'items-center justify-center',
                TILE[size].box,
                variant === 'solid' ? 'bg-primary' : 'bg-primary/10',
                className,
            )}
            style={glow}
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
