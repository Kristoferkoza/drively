import { Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react-native';

import {
    Badge,
    EmptyState,
    Group,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchSchoolChatThreads,
    type ChatThread,
} from '@/features/schoolChat/api';
import { groupThreads, previewLine } from '@/features/schoolChat/threads';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's conversations, ordered by whose turn it is.
 *
 * A queue sorted purely by time buries the one unanswered question under ten
 * finished conversations, so threads the school owes a reply to come first -
 * unread ones and ones whose last word was the learner's.
 */
export default function SchoolThreadsScreen() {
    const access = useSchoolAccess('chat:view');
    const schoolUuid = access.schoolUuid;

    const threads = useQuery({
        queryKey: ['school-chat-threads', schoolUuid],
        queryFn: () => fetchSchoolChatThreads(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(threads.error);

    const groups = threads.data
        ? groupThreads(threads.data)
        : { waitingOnUs: [], answered: [] };

    // `refetch` ignores a query's `enabled`, and this gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it. Wired only
    // once there is a school to ask about: on the gate's refusal a pull would
    // otherwise call the endpoint with "undefined" in the path.
    const refresh = schoolUuid ? () => threads.refetch() : undefined;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Wiadomości' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do wiadomości szkoły."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Wiadomości"
                    stats={
                        threads.data
                            ? [
                                  {
                                      label: 'Rozmowy',
                                      value: String(threads.data.length),
                                  },
                                  // The only number worth acting on: how many
                                  // are waiting on the school rather than on
                                  // the learner.
                                  ...(groups.waitingOnUs.length > 0
                                      ? [
                                            {
                                                label: 'Bez odpowiedzi',
                                                value: String(
                                                    groups.waitingOnUs.length,
                                                ),
                                            },
                                        ]
                                      : []),
                              ]
                            : []
                    }
                />

                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję wiadomości"
                    isLoading={threads.isLoading}
                    isError={!!threads.error}
                    onRetry={threads.refetch}
                    errorText="Nie udało się wczytać wiadomości."
                >
                    {threads.data?.length === 0 ? (
                        <View className="px-5 pt-6">
                            <EmptyState
                                icon={MessageCircle}
                                title="Brak rozmów"
                                description="Nikt jeszcze nie napisał do szkoły. Rozmowa zaczyna się od kursanta albo od Ciebie na jego karcie."
                            />
                        </View>
                    ) : (
                        <>
                            {groups.waitingOnUs.length > 0 && (
                                <Section
                                    title="Czekają na odpowiedź"
                                    threads={groups.waitingOnUs}
                                />
                            )}
                            {groups.answered.length > 0 && (
                                <Section
                                    title="Odpowiedziane"
                                    threads={groups.answered}
                                />
                            )}
                        </>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

function Section({ title, threads }: { title: string; threads: ChatThread[] }) {
    return (
        <Group title={title}>
            {threads.map((thread, index) => (
                <ThreadRow
                    key={thread.enrollmentUuid}
                    thread={thread}
                    last={index === threads.length - 1}
                />
            ))}
        </Group>
    );
}

function ThreadRow({ thread, last }: { thread: ChatThread; last: boolean }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Rozmowa z ${thread.studentName}`}
            onPress={() =>
                router.push(`/szkola/wiadomosci/${thread.enrollmentUuid}`)
            }
            className={cn(
                'gap-0.5 px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-row items-center gap-2">
                <Text weight="bold" className="flex-1">
                    {thread.studentName}
                </Text>
                {thread.unreadCount > 0 && (
                    <Badge variant="destructive">
                        {String(thread.unreadCount)}
                    </Badge>
                )}
            </View>

            <Text className="text-dense text-muted-foreground">
                {previewLine(thread)}
            </Text>

            <Text className="text-caption text-muted-foreground">
                {`kat. ${thread.category} · ${formatDateTime(
                    thread.lastMessageAt,
                )}`}
            </Text>
        </Pressable>
    );
}
