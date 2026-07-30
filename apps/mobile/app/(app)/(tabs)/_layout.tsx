import { Tabs } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Ellipsis, type LucideIcon } from 'lucide-react-native';

import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    ALL_TABS,
    getPrimaryTabs,
    type MobileNavState,
} from '@/features/navigation/tabs';
import { fetchNotifications } from '@/features/notifications/api';
import { useThemeColors } from '@/theme/useThemeColors';

// Bottom tab shell for the authenticated area. Which tabs the bar carries is
// decided by src/features/navigation/tabs.ts, mirroring the web BottomNav: the
// screens are always registered (every route stays reachable), and the ones the
// bar has no room for are hidden with `href: null` and reached through "Więcej".
//
// Screens are declared in tabPriority order because the navigator draws them in
// declaration order — hiding a tab removes it from the bar without disturbing
// the rest, so the visible order matches getPrimaryTabs() without a second sort.
export default function TabsLayout() {
    const colors = useThemeColors();
    const { status, activeSchool } = useActiveSchool();

    // Same query key as the notifications screen's default filter, so the badge
    // shares that cache instead of firing a request of its own, and refreshes
    // when marking one read invalidates it.
    const notifications = useQuery({
        queryKey: ['notifications', 'all'],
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
            }}
        >
            {ALL_TABS.map((item) => (
                <Tabs.Screen
                    key={item.key}
                    name={item.name}
                    options={{
                        title: item.shortLabel ?? item.label,
                        tabBarAccessibilityLabel: item.label,
                        tabBarIcon: icon(item.icon),
                        tabBarBadge: badgeText(item.badge?.(nav) ?? null),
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
const badgeText = (count: number | null) =>
    count === null ? undefined : count > 99 ? '99+' : String(count);

// Tab icons take a raw color/size from the navigator, not classNames.
function icon(Icon: LucideIcon) {
    const TabBarIcon = ({ color, size }: { color: string; size: number }) => (
        <Icon color={color} size={size} />
    );
    TabBarIcon.displayName = `TabBarIcon(${Icon.displayName ?? Icon.name})`;
    return TabBarIcon;
}
