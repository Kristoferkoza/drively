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
 * Watek czatu kursanta ze szkola/instruktorem, jeden na caly kurs.
 * Odswieza sie pollingiem (`useChatPolling`) i oznacza wiadomosci jako
 * przeczytane przy wejsciu na zakladke oraz kazdorazowo, gdy polling
 * przyniesie nowe nieprzeczytane wiadomosci.
 */
export const CourseChatPanel = ({ courseUuid, chat }: CourseChatPanelProps) => {
    useChatPolling();

    const [sendState, sendFormAction, sendPending] = useActionState(
        sendMyCourseChatMessageAction,
        initialSendState,
    );
    // Po udanej wysylce zmieniamy klucz composera, zeby zamontowac go na nowo
    // i wyczyscic kontrolowane pole tresci (blad zostawia tresc nietknieta).
    const [composerKey, setComposerKey] = useState(0);

    // Bez toastow: wyslana wiadomosc od razu widac na liscie, a blad
    // pokazuje inline ErrorBox w composerze.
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
