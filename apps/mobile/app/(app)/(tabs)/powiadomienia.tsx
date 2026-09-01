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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

type NotificationFilter = {
    value: NotificationStatusFilter;
    label: string;
    icon: LucideIcon;
    emptyTitle: string;
    emptyDescription: string;
};

/**
 * One question with three answers, so a segmented control rather than three
 * chips: chips read as three independent switches, and this is a single choice.
 *
 * The labels are deliberately short. "Nieprzeczytane" beside the other two does
 * not fit across a 360 dp phone, and a segment whose label wraps onto a second
 * line makes the control taller than the rows it filters. "Nowe" is also the
 * word the badge already used.
 *
 * Every answer carries its own empty state. "Brak powiadomień" under the
 * "Przeczytane" filter was the wrong sentence as well as a bland one: the inbox
 * can be full and simply have nothing marked yet.
 */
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

// Every status gets a shape of its own, plus the theme colour that tints it.
// The glyph is what carries the fact: it survives greyscale, and it stays on
// the row long after the notification has been opened, which an accent that
// belongs to the unread state alone would not (DESIGN.md §5).
const STATUS_MARK: Record<
    NotificationStatus,
    { icon: LucideIcon; tone: keyof ThemeColors }
> = {
    success: { icon: CheckCircle2, tone: 'success' },
    warning: { icon: AlertTriangle, tone: 'warning' },
    error: { icon: XCircle, tone: 'destructive' },
    info: { icon: Info, tone: 'info' },
};

/**
 * The inbox: what the school has told the learner, and what is still unhandled.
 *
 * One question, asked by the header and answered by the list. The unread count
 * sits on the plate together with the single action that clears it, so the
 * number and its remedy are read in one glance.
 *
 * Unread is carried by the row itself rather than by a badge pinned to it: the
 * card surface and the bold title both stop the moment it is read. Twenty
 * identical cards each wearing a dot ranked nothing, which is what this screen
 * used to be.
 */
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
    const shown = data?.items.length ?? 0;
    const total = data?.totalCount ?? 0;
    const filter = FILTERS.find((item) => item.value === status) ?? FILTERS[0];

    // "Brak" is an answer, and the screen does not have one until the request
    // lands; the ellipsis says so without claiming an empty inbox. Keyed on the
    // data rather than on `isLoading`, because a first fetch that failed leaves
    // `isLoading` false with nothing to show, and this stat sits above
    // `QueryState`: it would print "Brak" beside the retry button, telling the
    // reader nothing waits for them at the moment the app cannot know that.
    const unreadValue = !data
        ? '…'
        : unreadCount > 0
          ? String(unreadCount)
          : 'Brak';

    // `totalCount` came down the wire from the first day and was never shown, so
    // a first page of twenty looked like the entire inbox. Deliberately not
    // `ListTruncationNotice`: its sentence sends the reader to the school panel,
    // which is not where a learner's own inbox continues.
    //
    // The forms are the genitive ones the frame "z <liczba> …" takes, so the
    // singular slot is "powiadomienia" and not the dictionary "powiadomienie".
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
                                    // history, so name the way back to it
                                    // rather than leaving the reader on an
                                    // empty screen.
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

/**
 * One notification, as a row rather than a card.
 *
 * The status keeps a shape of its own. The glyph is drawn on every row, read or
 * unread, so a rejected payment stays distinguishable from an announcement in
 * greyscale and stays distinguishable a week after it was opened; the tint only
 * accents the glyph, it is never the sole carrier (DESIGN.md §5).
 *
 * Unread is the whole row and not a dot on it: the card surface and the bold
 * title stop together the moment it is read, so the list ranks itself as the
 * thumb goes past.
 */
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

    // Everything the row shows goes into the row's own label, in reading order:
    // the reader gets the school and the date it was sent, and the action the
    // backend named, exactly as the eye does. The dot that used to announce the
    // unread state is gone, so that word is spelled out here too.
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
