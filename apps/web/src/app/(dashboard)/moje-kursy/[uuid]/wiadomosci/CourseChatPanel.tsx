'use client';

import { MessageCircle } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    ChatComposer,
    ChatMessageList,
    DISABLED_CHAT_NOTE,
    useChatThreadPanel,
    type ChatMessageDisplay,
} from '@/components/chat';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import type { ChatThread } from '@/lib/chat/schemas';
import { reportMyCourseChatMessageAction } from '@/lib/moderation/actions';

import {
    markMyCourseChatReadAction,
    sendMyCourseChatMessageAction,
} from '../../lib/actions/chat';

const REPORT_MESSAGE_DESCRIPTION = [
    'Opisz, dlaczego ta wiadomość narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}, nie do tej szkoły.`,
].join(' ');

interface CourseChatPanelProps {
    courseUuid: string;
    chat: ChatThread;
    initialMessage: string;
}

/** Marks messages read when the tab opens and every time polling brings new unread ones. */
export const CourseChatPanel = ({
    courseUuid,
    chat,
    initialMessage,
}: CourseChatPanelProps) => {
    const { sendFormAction, sendPending, composerKey, sendError } =
        useChatThreadPanel({
            sendAction: sendMyCourseChatMessageAction,
            unreadCount: chat.unreadCount,
            markRead: () => markMyCourseChatReadAction(courseUuid),
        });

    const messages: ChatMessageDisplay[] = chat.messages.map((message) => ({
        uuid: message.uuid,
        body: message.body,
        senderName: message.senderName,
        isOwn: message.isOwn,
        createdAt: message.createdAt,
    }));

    return (
        <Card>
            <CardHeader>
                <IconText icon={MessageCircle} iconTone="primary">
                    <CardTitle>{chat.schoolName}</CardTitle>
                </IconText>
                <CardDescription>
                    Wiadomości dotyczące tego kursu. Odpowiada biuro lub
                    instruktor.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                <ChatMessageList
                    messages={messages}
                    readOnly={!chat.canSend}
                    renderReportAction={(message) => (
                        <ReportContentDialog
                            action={(prev, formData) =>
                                reportMyCourseChatMessageAction(
                                    courseUuid,
                                    message.uuid,
                                    prev,
                                    formData,
                                )
                            }
                            title="Zgłoś wiadomość"
                            description={REPORT_MESSAGE_DESCRIPTION}
                        />
                    )}
                />

                <ChatComposer
                    key={composerKey}
                    formAction={sendFormAction}
                    pending={sendPending}
                    disabled={!chat.canSend}
                    disabledNote={DISABLED_CHAT_NOTE}
                    // The prepared question fills the first composer only, so a
                    // sent message does not come back after the remount.
                    initialBody={composerKey === 0 ? initialMessage : ''}
                    errorMessage={sendError}
                >
                    <input type="hidden" name="courseUuid" value={courseUuid} />
                </ChatComposer>
            </CardContent>
        </Card>
    );
};
