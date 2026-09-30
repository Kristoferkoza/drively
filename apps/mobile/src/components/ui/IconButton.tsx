import { Pressable } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';

import { useThemeColors } from '@/theme/useThemeColors';

// 44x44 in pixels around a 20 glyph: the thumb aims at a target, not at an icon,
// and `h-11` would land at 38.5 dp because NativeWind resolves `rem` against 14.
export function IconButton({
    label,
    icon: Icon,
    onPress,
}: {
    label: string;
    icon: LucideIcon;
    onPress: () => void;
}) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            // `md`, not `lg`: a control standing on a surface is not a surface.
            className="h-[44px] w-[44px] items-center justify-center rounded-md border border-border active:bg-muted"
        >
            <Icon size={20} color={colors.foreground} />
        </Pressable>
    );
}
