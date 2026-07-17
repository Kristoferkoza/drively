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
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import {
    markMyCourseChatReadAction,
    sendMyCourseChatMessageAction,
} from '../../lib/actions';
import type { MyCourseChatPayload } from '../../lib/schemas';

const initialSendState: FormState = { success: false };

const DISABLED_CHAT_NOTE =
    'Kurs nie jest już aktywny - wątek tylko do odczytu.';

interface CourseChatPanelProps {
    courseUuid: string;
    chat: MyCourseChatPayload;
}

/**
 * Student's chat thread with the school/instructor, a single one for the
 * whole course. It refreshes through polling (`useChatPolling`) and marks
 * messages as read when the tab is opened, and every time polling brings
 * in new unread messages.
 */
export const CourseChatPanel = ({ courseUuid, chat }: CourseChatPanelProps) => {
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
                <ChatMessageList messages={messages} />

                <ChatComposer
                    key={composerKey}
                    formAction={sendFormAction}
                    pending={sendPending}
                    disabled={!chat.canSend}
                    disabledNote={DISABLED_CHAT_NOTE}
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
