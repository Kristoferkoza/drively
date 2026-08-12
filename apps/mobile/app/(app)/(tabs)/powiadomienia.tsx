import { useState } from 'react';
import { SectionList, View } from 'react-native';
import { router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react-native';

import {
    Badge,
    Button,
    Chip,
    EmptyState,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { NotificationCard } from '@/features/notifications/NotificationCard';
import { resolveNotificationRoute } from '@/features/notifications/actionRoute';
import {
    fetchNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    type NotificationStatusFilter,
} from '@/features/notifications/api';
import { groupNotificationsByDate } from '@/features/notifications/grouping';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const FILTERS: {
    key: NotificationStatusFilter;
    label: string;
    empty: string;
}[] = [
    {
        key: 'all',
        label: 'Wszystkie',
        empty: 'Nie masz jeszcze żadnych powiadomień.',
    },
    {
        key: 'unread',
        label: 'Nieprzeczytane',
        empty: 'Nie masz nieprzeczytanych powiadomień.',
    },
    {
        key: 'read',
        label: 'Przeczytane',
        empty: 'Nie masz przeczytanych powiadomień.',
    },
];

export default function NotificationsScreen() {
    const [status, setStatus] = useState<NotificationStatusFilter>('all');
    const queryClient = useQueryClient();

    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ['notifications', status],
        queryFn: () => fetchNotifications(status),
    });

    // Any mark-read changes both the list and the unread count, so refetch every
    // filter variant. ponytail: invalidate-then-refetch, not optimistic, the
    // round trip is quick and keeps the count authoritative.
    const invalidate = () =>
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
    const markRead = useMutation({
        mutationFn: markNotificationRead,
        onSuccess: invalidate,
    });
    const markAllRead = useMutation({
        mutationFn: markAllNotificationsRead,
        onSuccess: invalidate,
    });

    useAuthErrorSignOut(error ?? markAllRead.error ?? markRead.error);

    const sections = data ? groupNotificationsByDate(data.items) : [];
    const unreadCount = data?.unreadCount ?? 0;
    const emptyDescription =
        FILTERS.find((filter) => filter.key === status)?.empty ?? '';

    return (
        <Screen edges={['top']} className="gap-4 p-6">
            <View className="flex-row items-center gap-3">
                <Heading className="flex-1">Powiadomienia</Heading>
                {unreadCount > 0 ? (
                    <Badge variant="default">{`${unreadCount} nowe`}</Badge>
                ) : null}
            </View>

            <View className="flex-row gap-2">
                {FILTERS.map((filter) => (
                    <Chip
                        key={filter.key}
                        label={filter.label}
                        selected={filter.key === status}
                        onPress={() => setStatus(filter.key)}
                    />
                ))}
            </View>

            {unreadCount > 0 ? (
                <Button
                    variant="outline"
                    size="sm"
                    loading={markAllRead.isPending}
                    onPress={() => markAllRead.mutate()}
                >
                    Oznacz wszystkie jako przeczytane
                </Button>
            ) : null}

            <QueryState
                skeleton="list"
                loadingLabel="Wczytuję powiadomienia"
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać powiadomień."
            >
                <SectionList
                    className="flex-1"
                    sections={sections}
                    keyExtractor={(item) => item.uuid}
                    renderItem={({ item }) => {
                        const route = resolveNotificationRoute(item.actionUrl);
                        const canAct = !item.read || route !== null;
                        return (
                            <NotificationCard
                                notification={item}
                                accessibilityHint={
                                    route
                                        ? item.read
                                            ? 'Otwórz powiadomienie'
                                            : 'Otwórz i oznacz jako przeczytane'
                                        : 'Oznacz jako przeczytane'
                                }
                                onPress={
                                    canAct
                                        ? () => {
                                              if (!item.read) {
                                                  markRead.mutate(item.uuid);
                                              }
                                              if (route) {
                                                  router.push(route as never);
                                              }
                                          }
                                        : undefined
                                }
                            />
                        );
                    }}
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
                            description={emptyDescription}
                        />
                    }
                />
            </QueryState>
        </Screen>
    );
}
