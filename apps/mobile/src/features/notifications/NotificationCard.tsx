import { Pressable, View } from 'react-native';

import {
    AlertTriangle,
    CheckCircle2,
    Info,
    XCircle,
    type LucideIcon,
} from 'lucide-react-native';

import { Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { type Notification, type NotificationStatus } from './api';

const STATUS_ICON: Record<NotificationStatus, LucideIcon> = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: XCircle,
    info: Info,
};

// Which theme color key tints the status icon.
const STATUS_COLOR: Record<
    NotificationStatus,
    'success' | 'warning' | 'destructive' | 'info'
> = {
    success: 'success',
    warning: 'warning',
    error: 'destructive',
    info: 'info',
};

export function NotificationCard({
    notification,
    onPress,
    accessibilityHint = 'Oznacz jako przeczytane',
}: {
    notification: Notification;
    // Provided when a tap does something: mark an unread item read, open its
    // target, or both. Without it the card renders as a plain, non-interactive
    // card (a read notification with no native destination).
    onPress?: () => void;
    accessibilityHint?: string;
}) {
    const colors = useThemeColors();
    const Icon = STATUS_ICON[notification.status];
    const tint = colors[STATUS_COLOR[notification.status]];

    const card = (
        <Card
            className={`flex-row items-start gap-3 ${
                notification.read ? '' : 'border-l-4 border-l-primary'
            }`}
        >
            <View className="mt-0.5 h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Icon size={20} color={tint} />
            </View>

            <View className="flex-1 gap-1">
                <View className="flex-row items-start gap-2">
                    <Text weight="bold" className="flex-1">
                        {notification.title}
                    </Text>
                    {notification.read ? null : (
                        <View
                            accessibilityLabel="Nieprzeczytane"
                            className="mt-1.5 h-2.5 w-2.5 rounded-full bg-primary"
                        />
                    )}
                </View>

                <Text className="text-dense text-muted-foreground">
                    {notification.message}
                </Text>

                <Text className="text-caption text-muted-foreground">
                    {[
                        notification.schoolName,
                        formatDateTime(notification.createdAt),
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
            </View>
        </Card>
    );

    if (!onPress) return card;

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityHint={accessibilityHint}
            className="active:opacity-60"
        >
            {card}
        </Pressable>
    );
}
