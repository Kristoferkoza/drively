import { View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { Card, Heading, NavRow, Screen, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    getOverflowTabs,
    type MobileNavState,
} from '@/features/navigation/tabs';
import { fetchNotifications } from '@/features/notifications/api';

/**
 * Everything the bottom bar had no room for.
 *
 * Web opens a drawer over the page for this; on a phone a pushed screen is the
 * native shape for the same job, and it costs no sheet library. The list is the
 * registry's answer, so a destination can never appear in both places or in
 * neither.
 */
export default function MoreScreen() {
    const { status, activeSchool } = useActiveSchool();
    const notifications = useQuery({
        queryKey: ['notifications', 'all'],
        queryFn: () => fetchNotifications('all'),
    });

    const nav: MobileNavState = {
        isStaff: status === 'ready' && !!activeSchool,
        unreadNotifications: notifications.data?.unreadCount ?? 0,
    };

    const items = getOverflowTabs(nav);

    return (
        <Screen scroll className="gap-6 p-6">
            <Heading>Więcej</Heading>

            <Card className="gap-0 p-0">
                {items.map((item, index) => {
                    const count = item.badge?.(nav) ?? null;
                    return (
                        <View key={item.key}>
                            {index > 0 ? (
                                <View className="h-px bg-border" />
                            ) : null}
                            <NavRow
                                icon={item.icon}
                                label={item.label}
                                description={
                                    count
                                        ? `Nieprzeczytane: ${count}`
                                        : undefined
                                }
                                onPress={() =>
                                    router.push(
                                        item.name === 'index'
                                            ? '/'
                                            : `/${item.name}`,
                                    )
                                }
                            />
                        </View>
                    );
                })}
            </Card>

            <Text className="text-sm text-muted-foreground">
                Pozostałe sekcje są na pasku na dole ekranu.
            </Text>
        </Screen>
    );
}
