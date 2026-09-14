import { useState } from 'react';
import { Pressable, SectionList, View } from 'react-native';
import { router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    AlertTriangle,
    CheckCheck,
    CheckCircle2,
    ChevronRight,
    Inbox,
    Info,
    MailOpen,
    XCircle,
    type LucideIcon,
} from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { resolveNotificationRoute } from '@/features/notifications/actionRoute';
import {
    fetchNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    type Notification,
    type NotificationStatus,
    type NotificationStatusFilter,
} from '@/features/notifications/api';
import { groupNotificationsByDate } from '@/features/notifications/grouping';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

type NotificationFilter = {
    value: NotificationStatusFilter;
    label: string;
    icon: LucideIcon;
    emptyTitle: string;
    emptyDescription: string;
};

/** A segmented control, not chips: chips read as three switches and this is one choice. */
const FILTERS: NotificationFilter[] = [
    {
        value: 'all',
        label: 'Wszystkie',
        icon: Inbox,
        emptyTitle: 'Cisza w skrzynce',
        emptyDescription:
            'Szkoła nie wysłała Ci jeszcze żadnego powiadomienia. Termin jazdy, wynik egzaminu albo płatność do opłacenia przeczytasz właśnie tutaj.',
    },
    {
        value: 'unread',
        label: 'Nowe',
        icon: CheckCheck,
        emptyTitle: 'Wszystko przeczytane',
        emptyDescription:
            'Nic nie czeka na Twoją uwagę. Starsze powiadomienia zostają w widoku „Wszystkie”.',
    },
    {
        value: 'read',
        label: 'Przeczytane',
        icon: MailOpen,
        emptyTitle: 'Brak przeczytanych',
        emptyDescription:
            'Żadne powiadomienie nie zostało jeszcze oznaczone jako przeczytane. Gdy otworzysz nowe, trafi na tę listę.',
    },
];

// The glyph carries the fact: it survives greyscale and stays on the row long
// after the notification was opened, which an accent belonging to the unread
// state alone would not.
const STATUS_MARK: Record<
    NotificationStatus,
    { icon: LucideIcon; tone: keyof ThemeColors }
> = {
    success: { icon: CheckCircle2, tone: 'success' },
    warning: { icon: AlertTriangle, tone: 'warning' },
    error: { icon: XCircle, tone: 'destructive' },
    info: { icon: Info, tone: 'info' },
};

/** Unread is the row itself: the surface and the bold title stop the moment it is read. */
export default function NotificationsScreen() {
    const [status, setStatus] = useState<NotificationStatusFilter>('all');
    const queryClient = useQueryClient();

    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: keys.notifications.list(status),
        queryFn: () => fetchNotifications(status),
    });

    // Any mark-read changes both the list and the unread count, so refetch every
    // filter variant. ponytail: invalidate-then-refetch, not optimistic, the
    // round trip is quick and keeps the count authoritative.
    const invalidate = () =>
        queryClient.invalidateQueries({ queryKey: keys.notifications.all });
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
    const shown = data?.items.length ?? 0;
    const total = data?.totalCount ?? 0;
    const filter = FILTERS.find((item) => item.value === status) ?? FILTERS[0];

    // Keyed on the data rather than on `isLoading`: a first fetch that failed
    // leaves `isLoading` false with nothing to show, and this stat sits above
    // `QueryState`, so it would claim an empty inbox beside the retry button.
    const unreadValue = !data
        ? '…'
        : unreadCount > 0
          ? String(unreadCount)
          : 'Brak';

    // `totalCount` came down the wire from the first day and was never shown, so a
    // first page of twenty looked like the whole inbox. The forms are the genitive
    // ones the frame takes, so the singular slot is not the dictionary form.
    const truncation =
        shown > 0 && total > shown
            ? `Widocznych ${shown} z ${total} ${plural(
                  total,
                  'powiadomienia',
                  'powiadomień',
                  'powiadomień',
              )}. Pokazujemy najnowsze.`
            : null;

    return (
        <Screen edges={['top']}>
            <ScreenHeader
                // No plate: an inbox has no licence category and no letter of
                // its own, and an initial invented for it would be exactly the
                // decoration the plate is not for.
                title="Powiadomienia"
                stats={[{ label: 'Nowe', value: unreadValue }]}
            >
                {/* The one action that changes the number above it, so the
                    count and the way to clear it are read together. */}
                {unreadCount > 0 && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="self-start"
                        loading={markAllRead.isPending}
                        onPress={() => markAllRead.mutate()}
                    >
                        Oznacz wszystkie jako przeczytane
                    </Button>
                )}
            </ScreenHeader>

            <View className="px-5 pb-2 pt-4">
                <SegmentedControl
                    options={FILTERS}
                    value={status}
                    onChange={setStatus}
                />
            </View>

            {/* QueryState brings no padding of its own: its skeleton bars and
                its error message would start at the screen edge while every
                other element here is inset. The list underneath is full bleed
                on purpose (the hairlines and the unread surface run edge to
                edge, and each row pays its own px-5), so the inset is applied
                to those two states only. */}
            <View className={cn('flex-1', (isLoading || !!error) && 'px-5')}>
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
                        renderItem={({ item, index }) => {
                            const route = resolveNotificationRoute(
                                item.actionUrl,
                            );
                            const canAct = !item.read || route !== null;
                            return (
                                <NotificationRow
                                    notification={item}
                                    first={index === 0}
                                    opensScreen={route !== null}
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
                                                      markRead.mutate(
                                                          item.uuid,
                                                      );
                                                  }
                                                  if (route) {
                                                      router.push(
                                                          route as never,
                                                      );
                                                  }
                                              }
                                            : undefined
                                    }
                                />
                            );
                        }}
                        renderSectionHeader={({ section }) => (
                            <Label className="px-5 pb-2 pt-4">
                                {section.title}
                            </Label>
                        )}
                        stickySectionHeadersEnabled={false}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 24 }}
                        onRefresh={refetch}
                        refreshing={isRefetching}
                        ListFooterComponent={
                            truncation ? (
                                <Text
                                    className="px-5 pt-4 text-center text-caption text-muted-foreground"
                                    style={{ fontVariant: ['tabular-nums'] }}
                                >
                                    {truncation}
                                </Text>
                            ) : null
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={filter.icon}
                                title={filter.emptyTitle}
                                description={filter.emptyDescription}
                                action={
                                    // An inbox with nothing new still has a
                                    // history, so name the way back to it rather
                                    // than leaving the reader on an empty screen.
                                    status === 'unread' ? (
                                        <Button
                                            variant="outline"
                                            onPress={() => setStatus('all')}
                                        >
                                            Pokaż wszystkie
                                        </Button>
                                    ) : undefined
                                }
                            />
                        }
                    />
                </QueryState>
            </View>
        </Screen>
    );
}

/** The glyph is drawn on every row, so a rejected payment stays distinguishable in greyscale. */
function NotificationRow({
    notification,
    opensScreen,
    first,
    onPress,
    accessibilityHint = 'Oznacz jako przeczytane',
}: {
    notification: Notification;
    /** Whether the tap has a native destination, which the chevron promises. */
    opensScreen: boolean;
    /** The first row of a section closes the group with a top hairline. */
    first: boolean;
    // Provided when a tap does something: mark an unread item read, open its
    // target, or both. Without it the row renders as plain, non-interactive
    // text (a read notification with no native destination).
    onPress?: () => void;
    accessibilityHint?: string;
}) {
    const colors = useThemeColors();
    const unread = !notification.read;
    const mark = STATUS_MARK[notification.status];
    const StatusIcon = mark.icon;
    const meta = [
        notification.schoolName,
        formatDateTime(notification.createdAt),
    ]
        .filter(Boolean)
        .join(' · ');

    // Everything the row shows goes into the row's own label, in reading order. The
    // dot that used to announce the unread state is gone, so that word is spelled
    // out here too.
    const label = [
        unread ? 'Nieprzeczytane' : null,
        notification.title,
        notification.message,
        meta,
        opensScreen ? notification.actionLabel : null,
    ]
        .filter(Boolean)
        .join('. ');

    const body = (
        <View
            className={cn(
                'min-h-[44px] flex-row gap-3 border-b border-border px-5 py-3',
                // Unread sits on the card surface, read recedes into the page.
                // The rank is carried by the row, so nothing has to be repeated
                // as a badge on each one.
                unread ? 'bg-card' : 'bg-background',
                first && 'border-t',
            )}
        >
            {/* Aligned to the title's line rather than centred on the row: the
                status belongs to what the notification says, and a fixed glyph
                width keeps every title on the same vertical line. */}
            <View aria-hidden className="pt-0.5">
                <StatusIcon size={20} color={colors[mark.tone]} />
            </View>

            <View className="flex-1 gap-0.5">
                <Text
                    weight={unread ? 'bold' : 'regular'}
                    className={cn(
                        'text-dense',
                        !unread && 'text-muted-foreground',
                    )}
                >
                    {notification.title}
                </Text>

                {/* Clipped only when the row leads somewhere that shows
                    the whole thing. Half the notifications the product writes
                    resolve to no route (a legal-update digest names three
                    articles and opens nothing), and there is no notification
                    detail screen, so two lines would be all of it a reader
                    ever sees. */}
                <Text
                    numberOfLines={opensScreen ? 2 : undefined}
                    className="text-caption text-muted-foreground"
                >
                    {notification.message}
                </Text>

                {meta !== '' && (
                    <Text
                        className="text-caption text-muted-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {meta}
                    </Text>
                )}

                {/* The backend names the action in its own words ("Opłać ratę")
                    and nobody ever read it: the card was tappable and silent
                    about where it led. */}
                {opensScreen && notification.actionLabel ? (
                    <Text
                        weight="bold"
                        className="pt-0.5 text-caption text-link"
                    >
                        {notification.actionLabel}
                    </Text>
                ) : null}
            </View>

            {opensScreen && (
                // Centred on the row, not on its first line: the chevron
                // belongs to the whole target, which is the whole row.
                <View className="self-center">
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </View>
            )}
        </View>
    );

    if (!onPress) {
        return (
            <View accessible accessibilityLabel={label}>
                {body}
            </View>
        );
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={accessibilityHint}
            onPress={onPress}
            className="active:opacity-70"
        >
            {body}
        </Pressable>
    );
}
