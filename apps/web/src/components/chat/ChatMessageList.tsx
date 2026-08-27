'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { MessageSquare } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import { MessageBubble } from './MessageBubble';
import { groupChatMessagesByDay } from './chat-time';

export interface ChatMessageDisplay {
    uuid: string;
    body: string;
    senderName: string;
    isOwn: boolean;
    createdAt: Date;
}

interface ChatMessageListProps {
    messages: ChatMessageDisplay[];
    emptyDescription?: string;
    /** Report trigger for a received message (QA-STORE-005/D1), never called for `isOwn`. */
    renderReportAction?: (message: ChatMessageDisplay) => ReactNode;
}

/**
 * Chat thread message list, grouped by day, with auto-scroll to the bottom
 * when new messages arrive (via polling or the user's own send).
 */
export const ChatMessageList = ({
    messages,
    emptyDescription = 'Napisz pierwszą wiadomość - szkoła odpowie tutaj.',
    renderReportAction,
}: ChatMessageListProps) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) return;
        container.scrollTop = container.scrollHeight;
    }, [messages.length]);

    if (messages.length === 0) {
        return (
            <EmptyState
                icon={MessageSquare}
                variant="compact"
                title="Brak wiadomości"
                description={emptyDescription}
            />
        );
    }

    const groups = groupChatMessagesByDay(messages);

    return (
        // A region that scrolls has to be reachable by keyboard, or the
        // conversation above the fold is readable only with a mouse. `tabIndex`
        // puts it in the tab order and the role plus the name say what the stop
        // is for, so it does not read as an unexplained empty landing spot.
        <div
            ref={scrollContainerRef}
            tabIndex={0}
            role="log"
            aria-label="Historia wiadomości"
            className="focus-visible:focus-ring max-h-[55vh] space-y-4 overflow-y-auto"
        >
            {groups.map((group) => (
                <div key={group.dayLabel} className="space-y-3">
                    <p className="text-muted-foreground text-center text-xs">
                        {group.dayLabel}
                    </p>
                    {group.messages.map((message) => (
                        <MessageBubble
                            key={message.uuid}
                            body={message.body}
                            senderName={message.senderName}
                            isOwn={message.isOwn}
                            createdAt={message.createdAt}
                            reportSlot={
                                !message.isOwn && renderReportAction
                                    ? renderReportAction(message)
                                    : undefined
                            }
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};
