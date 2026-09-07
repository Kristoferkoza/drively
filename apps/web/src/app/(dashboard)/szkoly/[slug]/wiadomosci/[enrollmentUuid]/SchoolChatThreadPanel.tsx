'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';

import { DashboardHeader } from '@/components/DashboardHeader';
import {
    ChatComposer,
    ChatMessageList,
    useChatPolling,
} from '@/components/chat';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { Card, CardContent } from '@/components/ui/card';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { BRAND_NAME } from '@/lib/brand';
import { reportSchoolChatMessageAction } from '@/lib/moderation/actions';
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

const REPORT_MESSAGE_DESCRIPTION = [
    'Opisz, dlaczego ta wiadomość narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}.`,
].join(' ');

interface SchoolChatThreadPanelProps {
    schoolSlug: string;
    enrollmentUuid: string;
    chat: SchoolStudentChatPayload;
}

/**
 * School chat thread with a student (staff view), the counterpart of
 * `CourseChatPanel` on the student side. Refreshes via polling and marks
 * messages as read on entry and whenever polling brings in new unread
 * messages from the student.
 */
export const SchoolChatThreadPanel = ({
    schoolSlug,
    enrollmentUuid,
    chat,
}: SchoolChatThreadPanelProps) => {
    useChatPolling();

    const [sendState, sendFormAction, sendPending] = useActionState(
        sendSchoolChatMessageAction,
        initialSendState,
    );
    // After a successful send we change the composer key to remount it and
    // clear the controlled body field (an error leaves the body untouched).
    const [composerKey, setComposerKey] = useState(0);

    // No toasts: a sent message shows up in the list right away, and an
    // error is surfaced by the inline ErrorBox in the composer.
    useFormStateToast(sendState, {
        onSuccess: () => setComposerKey((key) => key + 1),
        showSuccessToast: false,
        showErrorToast: false,
    });

    const [, startTransition] = useTransition();

    useEffect(() => {
        if (chat.unreadCount === 0) return;
        startTransition(() => {
            void markSchoolChatReadAction(schoolSlug, enrollmentUuid);
        });
    }, [schoolSlug, enrollmentUuid, chat.unreadCount, startTransition]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={chat.studentName}
                description={`kat. ${chat.category}${chat.courseLabel ? ` · ${chat.courseLabel}` : ''}`}
                backLinkHref={schoolRoutes.messages.format({ schoolSlug })}
                backLinkText="Wróć do wiadomości"
            />

            <Card>
                <CardContent className="space-y-4 pt-6">
                    <ChatMessageList
                        messages={chat.messages}
                        emptyDescription="Napisz pierwszą wiadomość - kursant odpowie tutaj."
                        renderReportAction={(message) => (
                            <ReportContentDialog
                                action={(prev, formData) =>
                                    reportSchoolChatMessageAction(
                                        schoolSlug,
                                        enrollmentUuid,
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
                        errorMessage={
                            !sendState.success ? sendState.message : undefined
                        }
                    >
                        <input
                            type="hidden"
                            name="schoolSlug"
                            value={schoolSlug}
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
