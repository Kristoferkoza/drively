import { Pressable, View } from 'react-native';

import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

// A tappable entry on the theory hub (Szybka powtórka, Twoje błędy, Kategorie,
// Egzamin próbny). When disabled (e.g. paywalled or nothing to do) it shows a
// hint instead of the subtitle and drops the chevron.
export function TheoryEntryCard({
    icon: Icon,
    title,
    subtitle,
    onPress,
    disabled = false,
    disabledHint,
}: {
    icon: LucideIcon;
    title: string;
    subtitle: string;
    onPress: () => void;
    disabled?: boolean;
    disabledHint?: string;
}) {
    const colors = useThemeColors();
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            className={`flex-row items-center gap-3 rounded-lg border border-border bg-card p-4 ${
                disabled ? 'opacity-60' : 'active:bg-muted'
            }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Icon size={20} color={colors.primary} />
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{title}</Text>
                <Text className="text-dense text-muted-foreground">
                    {disabled && disabledHint ? disabledHint : subtitle}
                </Text>
            </View>
            {disabled ? null : (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            )}
        </Pressable>
    );
}
