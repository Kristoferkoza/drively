import { useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { FlatList, View, type TextStyle } from 'react-native';
import { Stack } from 'expo-router';

import { MessageCircle } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    FormError,
    Input,
    KeyboardAvoiding,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { ReportButton } from '@/features/moderation/ReportButton';
import { type ContentReportReason } from '@/features/moderation/api';
import {
    buildTranscript,
    describeTranscriptTruncation,
    type TranscriptRow,
} from '@/lib/chatTranscript';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

type ChatThreadMessage = {
    uuid: string;
    body: string;
    senderName: string;
    senderRole: 'student' | 'staff';
    createdAt: string;
};

// The school's word looks the same to the learner and to a colleague, as on the web.
const SENDER_CAPTION: Record<ChatThreadMessage['senderRole'], string | null> = {
    staff: 'Szkoła',
    student: null,
};

type Report = (reason: ContentReportReason) => Promise<void>;

type ChatComposer = {
    placeholder: string;
    pending: boolean;
    failed: boolean;
    // `clear` empties the draft; the caller runs it once the message is saved.
    onSend: (body: string, clear: () => void) => void;
};

// A chat thread on one screen, the same for the learner and the school: what differs
// is who may be reported, whether "Nowe" marks a place, and what guards the thread.
export function ChatThread<TMessage extends ChatThreadMessage>({
    title,
    header,
    messages,
    query,
    emptyDescription,
    report,
    unreadFrom = null,
    composer,
    composerUnavailable,
    gate = (content) => content,
}: {
    title: string;
    header: ComponentProps<typeof ScreenHeader>;
    messages: TMessage[] | undefined;
    query: {
        isLoading: boolean;
        isError: boolean;
        onRetry: () => void;
        loadingLabel: string;
        errorText: string;
    };
    emptyDescription: string;
    // Null keeps the message without a report button.
    report: (message: TMessage) => Report | null;
    unreadFrom?: string | null;
    composer?: ChatComposer;
    composerUnavailable?: string;
    gate?: (content: ReactNode) => ReactNode;
}) {
    // The clock is read once, here, and handed to the helper. Every day heading
    // in one render then agrees about which day is "Dziś", and the grouping
    // stays a pure function the tests can pin to a fixed date.
    const rows = useMemo(
        () => buildTranscript(messages ?? [], new Date()),
        [messages],
    );
    const truncation = describeTranscriptTruncation(messages?.length ?? 0);

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title }} />

            <KeyboardAvoiding className="flex-1" verticalOffset={96}>
                <ScreenHeader {...header} />

                {/* The padding lives here: a gate's and QueryState's error branches have
                    none, and their message and retry would sit flush against the edges. */}
                <View className="flex-1 px-5">
                    {gate(
                        <>
                            <View className="flex-1">
                                <QueryState skeleton="list" {...query}>
                                    <Transcript
                                        rows={rows}
                                        truncation={truncation}
                                        emptyDescription={emptyDescription}
                                        unreadFrom={unreadFrom}
                                        report={report}
                                    />
                                </QueryState>
                            </View>

                            {composer ? (
                                <Composer {...composer} />
                            ) : composerUnavailable ? (
                                <Text className="-mx-5 border-t border-border px-5 py-4 text-dense text-muted-foreground">
                                    {composerUnavailable}
                                </Text>
                            ) : null}
                        </>,
                    )}
                </View>
            </KeyboardAvoiding>
        </Screen>
    );
}

// The list is inverted to open on the newest message, and `buildTranscript`
// already reversed the rows, which makes the footer the top of the screen and
// the right place for the truncation note.
function Transcript<TMessage extends ChatThreadMessage>({
    rows,
    truncation,
    emptyDescription,
    unreadFrom,
    report,
}: {
    rows: TranscriptRow<TMessage>[];
    truncation: string | null;
    emptyDescription: string;
    unreadFrom: string | null;
    report: (message: TMessage) => Report | null;
}) {
    if (rows.length === 0) {
        return (
            <View className="flex-1 justify-center">
                <EmptyState
                    icon={MessageCircle}
                    title="Brak wiadomości"
                    description={emptyDescription}
                />
            </View>
        );
    }

    return (
        <FlatList
            className="flex-1"
            contentContainerClassName="py-4"
            data={rows}
            inverted
            keyExtractor={(row) => row.key}
            renderItem={({ item }) =>
                item.kind === 'day' ? (
                    <DaySeparator label={item.label} />
                ) : (
                    <MessageTurn
                        message={item.message}
                        time={item.time}
                        firstUnread={item.message.uuid === unreadFrom}
                        report={report(item.message)}
                    />
                )
            }
            ListFooterComponent={
                truncation ? (
                    <Text className="pb-4 text-center text-caption text-muted-foreground">
                        {truncation}
                    </Text>
                ) : null
            }
            showsVerticalScrollIndicator={false}
        />
    );
}

// The date, said once for the whole day, on a ruled uppercase Label. Repeating
// "dd.mm.yyyy, hh:mm" under every message spent a line per message on the one
// fact that changes least.
function DaySeparator({ label }: { label: string }) {
    return (
        <View className="flex-row items-center gap-3 pb-2 pt-4">
            <Label style={TABULAR}>{label}</Label>
            <View className="h-px flex-1 bg-border" />
        </View>
    );
}

// Says "Nowe" as well as carrying the accent colour, because colour is never
// the only signal.
function UnreadMarker() {
    return (
        <View className="flex-row items-center gap-3 pb-1 pt-4">
            <Label className="text-link">Nowe</Label>
            <View className="h-px flex-1 bg-primary" />
        </View>
    );
}

// The landmark is drawn inside the first unread cell rather than spliced into the
// array: an inverted FlatList flips each cell back, so no index is reasoned about
// backwards. Reporting stays visible without a hidden gesture, as store policy asks.
function MessageTurn({
    message,
    time,
    firstUnread,
    report,
}: {
    message: ChatThreadMessage;
    time: string;
    firstUnread: boolean;
    report: Report | null;
}) {
    return (
        <View testID={`chat-message-${message.uuid}`}>
            {firstUnread ? <UnreadMarker /> : null}

            <View className="gap-1 py-2">
                <View className="flex-row items-baseline gap-2">
                    <Text
                        weight="bold"
                        numberOfLines={1}
                        className="shrink text-dense"
                    >
                        {message.senderName}
                    </Text>
                    {SENDER_CAPTION[message.senderRole] ? (
                        <Text className="text-caption text-link">
                            {SENDER_CAPTION[message.senderRole]}
                        </Text>
                    ) : null}
                    <Text
                        className="text-caption text-muted-foreground"
                        style={TABULAR}
                    >
                        {time}
                    </Text>
                </View>

                <Text className="text-dense">{message.body}</Text>

                {report && <ReportButton onReport={report} />}
            </View>
        </View>
    );
}

// The divider runs full width against the screen's own padding, so the composer
// reads as a separate surface rather than as the last turn.
function Composer({ placeholder, pending, failed, onSend }: ChatComposer) {
    const [draft, setDraft] = useState('');

    const submit = () => {
        const body = draft.trim();
        if (body) onSend(body, () => setDraft(''));
    };

    return (
        <View className="-mx-5 border-t border-border px-5 py-3">
            {failed && (
                <FormError className="pb-2">
                    Nie udało się wysłać wiadomości. Spróbuj ponownie.
                </FormError>
            )}

            <View className="flex-row items-end gap-2">
                <Input
                    value={draft}
                    onChangeText={setDraft}
                    multiline
                    maxLength={2000}
                    placeholder={placeholder}
                    className="max-h-32 flex-1"
                    editable={!pending}
                    textAlignVertical="top"
                    accessibilityLabel="Treść wiadomości"
                />
                <Button
                    size="sm"
                    loading={pending}
                    disabled={!draft.trim()}
                    onPress={submit}
                >
                    Wyślij
                </Button>
            </View>
        </View>
    );
}
