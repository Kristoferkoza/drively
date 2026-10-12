'use client';

import { DashboardHeader } from '@/components/DashboardHeader';
import {
    ChatComposer,
    ChatMessageList,
    DISABLED_CHAT_NOTE,
    useChatThreadPanel,
} from '@/components/chat';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { Card, CardContent } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import type { SchoolStudentChat } from '@/lib/chat/schemas';
import { reportSchoolChatMessageAction } from '@/lib/moderation/actions';
import { schoolRoutes } from '@/lib/routes';

import { StudentNoAccountNotice } from '../../kursanci/components/StudentNoAccountNotice';
import {
    markSchoolChatReadAction,
    sendSchoolChatMessageAction,
} from '../lib/actions';
import { canStaffReportMessage } from '../lib/message-report';

const REPORT_MESSAGE_DESCRIPTION = [
    'Opisz, dlaczego ta wiadomość narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}.`,
].join(' ');

interface SchoolChatThreadPanelProps {
    schoolSlug: string;
    enrollmentUuid: string;
    chat: SchoolStudentChat;
    canInvite: boolean;
}

/** Marks messages read on entry and whenever polling brings new unread ones from the student. */
export const SchoolChatThreadPanel = ({
    schoolSlug,
    enrollmentUuid,
    chat,
    canInvite,
}: SchoolChatThreadPanelProps) => {
    const { sendFormAction, sendPending, composerKey, sendError } =
        useChatThreadPanel({
            sendAction: sendSchoolChatMessageAction,
            unreadCount: chat.unreadCount,
            markRead: () =>
                markSchoolChatReadAction(schoolSlug, enrollmentUuid),
        });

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
                        readOnly={!chat.canSend}
                        emptyDescription="Napisz pierwszą wiadomość - kursant odpowie tutaj."
                        renderReportAction={(message) =>
                            canStaffReportMessage(message) ? (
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
                            ) : null
                        }
                    />

                    {!chat.studentAccountActivated && (
                        <StudentNoAccountNotice
                            schoolSlug={schoolSlug}
                            courseUuid={enrollmentUuid}
                            canInvite={canInvite}
                        />
                    )}

                    <ChatComposer
                        key={composerKey}
                        formAction={sendFormAction}
                        pending={sendPending}
                        disabled={!chat.canSend}
                        disabledNote={DISABLED_CHAT_NOTE}
                        errorMessage={sendError}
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
