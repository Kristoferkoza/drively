import { View } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';

import { Card, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Local on purpose: `teoria/offline.tsx` grew the same shape, and lifting one
// component out of two is a change to `components/ui` this screen does not own.
export function Note({
    icon: Icon,
    tone = 'muted',
    marker = false,
    children,
}: {
    icon: LucideIcon;
    tone?: 'muted' | 'destructive';
    /** At most one card per view wears it, the one to act on first. */
    marker?: boolean;
    children: string;
}) {
    const colors = useThemeColors();
    const destructive = tone === 'destructive';

    return (
        <Card
            weight="quiet"
            marker={marker}
            className="flex-row items-start gap-3"
        >
            <View className="mt-0.5">
                <Icon
                    size={18}
                    color={
                        destructive
                            ? colors.destructive
                            : colors['muted-foreground']
                    }
                    aria-hidden
                />
            </View>
            <Text
                className={cn(
                    'flex-1 text-dense',
                    destructive && 'text-destructive',
                )}
            >
                {children}
            </Text>
        </Card>
    );
}
