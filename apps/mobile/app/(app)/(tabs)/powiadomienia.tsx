import { SectionList, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react-native';

import {
    Badge,
    EmptyState,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { NotificationCard } from '@/features/notifications/NotificationCard';
import { fetchNotifications } from '@/features/notifications/api';
import { groupNotificationsByDate } from '@/features/notifications/grouping';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function NotificationsScreen() {
    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ['notifications'],
        queryFn: fetchNotifications,
    });

    useAuthErrorSignOut(error);

    const sections = data ? groupNotificationsByDate(data.items) : [];

    return (
        <Screen className="gap-4 p-6">
            <View className="flex-row items-center gap-3">
                <Heading className="flex-1">Powiadomienia</Heading>
                {data && data.unreadCount > 0 ? (
                    <Badge variant="default">{`${data.unreadCount} nowe`}</Badge>
                ) : null}
            </View>

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać powiadomień."
            >
                <SectionList
                    className="flex-1"
                    sections={sections}
                    keyExtractor={(item) => item.uuid}
                    renderItem={({ item }) => (
                        <NotificationCard notification={item} />
                    )}
                    renderSectionHeader={({ section }) => (
                        <Text
                            weight="bold"
                            className="bg-background pb-2 pt-4 text-sm text-muted-foreground"
                        >
                            {section.title}
                        </Text>
                    )}
                    ItemSeparatorComponent={() => <View className="h-3" />}
                    stickySectionHeadersEnabled={false}
                    showsVerticalScrollIndicator={false}
                    onRefresh={refetch}
                    refreshing={isRefetching}
                    ListEmptyComponent={
                        <EmptyState
                            icon={Bell}
                            title="Brak powiadomień"
                            description="Nie masz jeszcze żadnych powiadomień."
                        />
                    }
                />
            </QueryState>
        </Screen>
    );
}
