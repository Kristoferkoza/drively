import { type ReactNode } from 'react';
import { View } from 'react-native';

import { SearchX, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

import { Heading, Text } from './Text';

// The single empty/placeholder component (mirrors the web EmptyState): a muted
// icon tile, title, optional description, optional action slot. Web's variant
// matrix is skipped until a screen needs compact/inline.
// ponytail: one variant now; add compact/inline when a real screen wants them.
export function EmptyState({
    title,
    description,
    icon: Icon = SearchX,
    action,
    className,
}: {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
    className?: string;
}) {
    const colors = useThemeColors();
    return (
        <View
            className={cn(
                'w-full items-center justify-center gap-4 px-6 py-10',
                className,
            )}
        >
            <View className="h-20 w-20 items-center justify-center rounded-2xl bg-muted">
                <Icon size={32} color={colors['muted-foreground']} />
            </View>
            <View className="items-center gap-2">
                <Heading className="text-center text-xl">{title}</Heading>
                {description ? (
                    <Text className="max-w-xs text-center text-sm text-muted-foreground">
                        {description}
                    </Text>
                ) : null}
            </View>
            {action ? <View>{action}</View> : null}
        </View>
    );
}
