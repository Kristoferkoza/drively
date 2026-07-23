import { View } from 'react-native';

import { type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

import { Card } from './Card';
import { Heading, Label, Text } from './Text';

// KPI tile (mirrors the web MetricTile 'card' variant): optional icon chip,
// label, big value, optional helper. The web variant matrix is skipped until a
// screen needs summary/centered/etc.
// ponytail: one variant now; add the others when a real screen wants them.
export function MetricTile({
    label,
    value,
    helper,
    icon: Icon,
    className,
}: {
    label: string;
    value: string;
    helper?: string;
    icon?: LucideIcon;
    className?: string;
}) {
    const colors = useThemeColors();
    return (
        <Card className={cn('gap-2', className)}>
            {Icon ? (
                <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Icon size={20} color={colors['muted-foreground']} />
                </View>
            ) : null}
            <View className="gap-1">
                <Label>{label}</Label>
                <Heading
                    className="text-2xl"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {value}
                </Heading>
                {helper ? (
                    <Text className="text-xs text-muted-foreground">
                        {helper}
                    </Text>
                ) : null}
            </View>
        </Card>
    );
}
