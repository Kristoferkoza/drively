'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';

import { MessageCircle } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import {
    ChatComposer,
    ChatMessageList,
    useChatPolling,
    type ChatMessageDisplay,
} from '@/components/chat';
import { Card, CardContent } from '@/components/ui/card';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    markSchoolChatReadAction,
    sendSchoolChatMessageAction,
} from '../lib/actions';
import type { SchoolStudentChatPayload } from '../lib/schemas';

const initialSendState: FormState = { success: false };

const DISABLED_CHAT_NOTE =
    'Kurs nie jest już aktywny - wątek tylko do odczytu.';

interface SchoolChatThreadPanelProps {
    schoolUuid: string;
    enrollmentUuid: string;
    chat: SchoolStudentChatPayload;
}

/**
 * Watek czatu szkoly z kursantem (widok staffu), analogiczny do
 * `CourseChatPanel` po stronie kursanta. Odswieza sie pollingiem i oznacza
 * wiadomosci jako przeczytane przy wejsciu oraz gdy polling przyniesie nowe
 * nieprzeczytane wiadomosci kursanta.
 */
export const SchoolChatThreadPanel = ({
    schoolUuid,
    enrollmentUuid,
    chat,
}: SchoolChatThreadPanelProps) => {
    useChatPolling();

    const [sendState, sendFormAction, sendPending] = useActionState(
        sendSchoolChatMessageAction,
        initialSendState,
    );
    // Composer jest niekontrolowanym formularzem - po udanej wysylce zmieniamy
    // klucz, zeby go zamontowac na nowo i wyczyscic pole tresci.
    const [composerKey, setComposerKey] = useState(0);

    useFormStateToast(sendState, {
        onSuccess: () => setComposerKey((key) => key + 1),
    });

    const [, startTransition] = useTransition();

    useEffect(() => {
        if (chat.unreadCount === 0) return;
        startTransition(() => {
            void markSchoolChatReadAction(schoolUuid, enrollmentUuid);
        });
    }, [schoolUuid, enrollmentUuid, chat.unreadCount, startTransition]);

    const messages: ChatMessageDisplay[] = chat.messages.map((message) => ({
        uuid: message.uuid,
        body: message.body,
        senderName: message.senderName,
        isOwn: message.isOwn,
        createdAt: message.createdAt,
    }));

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={chat.studentName}
                description={`kat. ${chat.category}${chat.courseLabel ? ` · ${chat.courseLabel}` : ''}`}
                icon={MessageCircle}
                iconColor="blue"
                backLinkHref={schoolRoutes.messages.format({ schoolUuid })}
                backLinkText="Wróć do wiadomości"
            />

            <Card>
                <CardContent className="space-y-4 pt-6">
                    <ChatMessageList
                        messages={messages}
                        emptyDescription="Napisz pierwszą wiadomość - kursant odpowie tutaj."
                    />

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
                        <input
                            type="hidden"
                            name="schoolUuid"
                            value={schoolUuid}
                        />
                        <input
                            type="hidden"
                            name="enrollmentUuid"
                            value={enrollmentUuid}
                        />
                    </ChatComposer>
                </CardContent>
            </Card>
        </div>
    );
};
