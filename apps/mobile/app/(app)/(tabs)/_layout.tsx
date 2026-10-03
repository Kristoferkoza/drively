import { Tabs } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Ellipsis, type LucideIcon } from 'lucide-react-native';

import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    ALL_TABS,
    barLabel,
    getPrimaryTabs,
    type MobileNavState,
} from '@/features/navigation/tabs';
import { fetchNotifications } from '@/features/notifications/api';
import { keys } from '@/lib/query/keys';
import { useThemeColors } from '@/theme/useThemeColors';

// Screens are always registered, so every route stays reachable, and the ones the
// bar has no room for are hidden with `href: null`. Declared in tabPriority order,
// because the navigator draws them in declaration order.
export default function TabsLayout() {
    const colors = useThemeColors();
    const { status, activeSchool } = useActiveSchool();

    // Same query key as the notifications screen's default filter, so the badge
    // shares that cache instead of firing a request of its own, and refreshes
    // when marking one read invalidates it.
    const notifications = useQuery({
        queryKey: keys.notifications.list('all'),
        queryFn: () => fetchNotifications('all'),
    });

    const nav: MobileNavState = {
        isStaff: status === 'ready' && !!activeSchool,
        unreadNotifications: notifications.data?.unreadCount ?? 0,
    };

    const primaryKeys = new Set(getPrimaryTabs(nav).map((item) => item.key));

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors['muted-foreground'],
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                },
                tabBarLabelStyle: {
                    fontFamily: 'Manrope_400Regular',
                    fontSize: 10,
                },
                // Natural widths with the slack shared out, as on web: an equal
                // fifth of a 360-point bar cut "Powiadomienia" short.
                tabBarItemStyle: { flex: 0, flexGrow: 1, flexShrink: 1 },
            }}
        >
            {ALL_TABS.map((item) => (
                <Tabs.Screen
                    key={item.key}
                    name={item.name}
                    options={{
                        title: barLabel(item),
                        tabBarAccessibilityLabel: item.label,
                        tabBarIcon: icon(item.icon),
                        ...badgeOptions(item.badge?.(nav) ?? null),
                        // null keeps the screen registered and drops it from the
                        // bar; "Więcej" is where it is reached from.
                        href: primaryKeys.has(item.key) ? undefined : null,
                    }}
                />
            ))}

            <Tabs.Screen
                name="wiecej"
                options={{
                    title: 'Więcej',
                    tabBarIcon: icon(Ellipsis),
                }}
            />
        </Tabs>
    );
}

// A badge past three digits stops being a count and starts being a smudge.
// The navigator caps a badge at its icon's width (24 points on Android), which cut
// "99+" to "9…", so that one gets a width of its own and a count keeps the circle.
const badgeOptions = (count: number | null) => {
    if (count === null) return {};
    if (count > 99) {
        return { tabBarBadge: '99+', tabBarBadgeStyle: { width: 36 } };
    }
    return { tabBarBadge: String(count) };
};

// Tab icons take a raw color/size from the navigator, not classNames.
function icon(Icon: LucideIcon) {
    const TabBarIcon = ({ color, size }: { color: string; size: number }) => (
        <Icon color={color} size={size} />
    );
    TabBarIcon.displayName = `TabBarIcon(${Icon.displayName ?? Icon.name})`;
    return TabBarIcon;
}
