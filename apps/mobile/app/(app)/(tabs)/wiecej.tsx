import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { Group, NavRow, Screen, ScreenHeader, Text } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    getOverflowTabs,
    tabHref,
    type MobileNavState,
} from '@/features/navigation/tabs';
import { fetchNotifications } from '@/features/notifications/api';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/** The list is the registry's answer, so a destination can never appear in both places or neither. */
export default function MoreScreen() {
    const { status, activeSchool } = useActiveSchool();
    const me = useQuery({ queryKey: keys.me.all, queryFn: fetchMe });
    const notifications = useQuery({
        queryKey: keys.notifications.list('all'),
        queryFn: () => fetchNotifications('all'),
    });
    useAuthErrorSignOut(notifications.error);

    const nav: MobileNavState = {
        isStaff: status === 'ready' && !!activeSchool,
        unreadNotifications: notifications.data?.unreadCount ?? 0,
    };

    const items = getOverflowTabs(nav);

    return (
        // A tab screen owns the top inset: the bar hides the navigator header,
        // so the header below is the only place this screen names itself.
        <Screen scroll edges={['top']} className="pb-6">
            <ScreenHeader
                eyebrow={activeSchool?.schoolName ?? me.data?.email}
                title="Więcej"
            />

            <Group>
                {items.map((item, index) => {
                    const count = item.badge?.(nav) ?? null;
                    return (
                        <NavRow
                            key={item.key}
                            icon={item.icon}
                            label={item.label}
                            description={
                                count ? `Nieprzeczytane: ${count}` : undefined
                            }
                            className={
                                index < items.length - 1
                                    ? 'border-b border-border'
                                    : undefined
                            }
                            onPress={() => router.push(tabHref(item))}
                            last
                        />
                    );
                })}
            </Group>

            <Text className="px-5 pt-4 text-caption text-muted-foreground">
                Pozostałe sekcje są na pasku na dole ekranu.
            </Text>
        </Screen>
    );
}
