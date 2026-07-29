import { Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ChevronRight } from 'lucide-react-native';

import {
    Badge,
    Card,
    EmptyState,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchOperationsInbox,
    type InboxItem,
} from '@/features/operations/api';
import {
    describeParties,
    getItemHref,
    groupByBucket,
} from '@/features/operations/buckets';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * What the school still owes somebody, worst first.
 *
 * The buckets and the urgency are the backend's answer, not a sort applied
 * here: an overdue item and a "later" one are two different amounts of trouble,
 * and ordering by date alone would bury the first under the second.
 *
 * Rows lead to the screen that resolves them where this build has one. A row
 * that goes nowhere beats a row that goes to a blank screen, so the rest stay
 * unlinked rather than guessing a route.
 */
export default function SchoolInboxScreen() {
    const access = useSchoolAccess('students:view');
    const schoolUuid = access.schoolUuid;

    const inbox = useQuery({
        queryKey: ['operations-inbox', schoolUuid],
        queryFn: () => fetchOperationsInbox(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(inbox.error);

    const groups = inbox.data ? groupByBucket(inbox.data.items) : [];

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Do zrobienia' }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do skrzynki operacyjnej szkoły."
            >
                <QueryState
                    isLoading={inbox.isLoading}
                    isError={!!inbox.error}
                    onRetry={inbox.refetch}
                    errorText="Nie udało się wczytać skrzynki."
                >
                    {groups.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            title="Nic nie czeka"
                            description="Szkoła nie ma otwartych spraw operacyjnych. Nowe pojawią się tu same."
                        />
                    ) : (
                        <View className="gap-6">
                            {groups.map((group) => (
                                <View key={group.key} className="gap-3">
                                    <Heading className="text-lg">
                                        {`${group.label} (${group.items.length})`}
                                    </Heading>
                                    {group.items.map((item) => (
                                        <InboxRow key={item.id} item={item} />
                                    ))}
                                </View>
                            ))}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

function InboxRow({ item }: { item: InboxItem }) {
    const colors = useThemeColors();
    const href = getItemHref(item);
    const parties = describeParties(item);

    const card = (
        <Card className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
                <Text weight="bold">{item.title}</Text>
                {parties ? (
                    <Text className="text-sm text-muted-foreground">
                        {parties}
                    </Text>
                ) : null}
                {item.dueAt ? (
                    <Text className="text-xs text-muted-foreground">
                        {`Termin: ${formatDateTime(item.dueAt)}`}
                    </Text>
                ) : null}
                {item.urgent ? (
                    <Badge variant="destructive">Pilne</Badge>
                ) : null}
            </View>
            {href ? (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            ) : null}
        </Card>
    );

    if (!href) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push(href as never)}
            className="active:opacity-70"
        >
            {card}
        </Pressable>
    );
}
