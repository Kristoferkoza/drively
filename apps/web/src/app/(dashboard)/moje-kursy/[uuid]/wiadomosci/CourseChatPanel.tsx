'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';

import { MessageCircle } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    ChatComposer,
    ChatMessageList,
    useChatPolling,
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

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { BRAND_NAME } from '@/lib/brand';
import { reportMyCourseChatMessageAction } from '@/lib/moderation/actions';
import type { FormState } from '@/types/form-state';

import {
    markMyCourseChatReadAction,
    sendMyCourseChatMessageAction,
} from '../../lib/actions';
import type { MyCourseChatPayload } from '../../lib/schemas';

const initialSendState: FormState = { success: false };

const DISABLED_CHAT_NOTE =
    'Kurs nie jest już aktywny - wątek tylko do odczytu.';

const REPORT_MESSAGE_DESCRIPTION = [
    'Opisz, dlaczego ta wiadomość narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}, nie do tej szkoły.`,
].join(' ');

interface CourseChatPanelProps {
    courseUuid: string;
    chat: MyCourseChatPayload;
    initialMessage: string;
}

/** Marks messages read when the tab opens and every time polling brings new unread ones. */
export const CourseChatPanel = ({
    courseUuid,
    chat,
    initialMessage,
}: CourseChatPanelProps) => {
    useChatPolling();

    const [sendState, sendFormAction, sendPending] = useActionState(
        sendMyCourseChatMessageAction,
        initialSendState,
    );
    // After a successful send we change the composer key to remount it and
    // clear the controlled body field (an error leaves the body untouched).
    const [composerKey, setComposerKey] = useState(0);

    // No toasts: a sent message shows up in the list right away, and an
    // error is rendered by the inline ErrorBox inside the composer.
    useFormStateToast(sendState, {
        onSuccess: () => setComposerKey((key) => key + 1),
        showSuccessToast: false,
        showErrorToast: false,
    });

    const [, startTransition] = useTransition();

    useEffect(() => {
        if (chat.unreadCount === 0) return;
        startTransition(() => {
            void markMyCourseChatReadAction(courseUuid);
        });
    }, [courseUuid, chat.unreadCount, startTransition]);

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
                    errorMessage={
                        !sendState.success ? sendState.message : undefined
                    }
                >
                    <input type="hidden" name="courseUuid" value={courseUuid} />
                </ChatComposer>
            </CardContent>
        </Card>
    );
};
