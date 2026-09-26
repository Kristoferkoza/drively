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

interface ChatMessageListProps<T extends ChatMessageDisplay> {
    messages: T[];
    emptyDescription?: string;
    /** A closed course: nobody can start the thread any more. */
    readOnly?: boolean;
    /** Report trigger for a received message, never called for `isOwn`. */
    renderReportAction?: (message: T) => ReactNode;
}

export const ChatMessageList = <T extends ChatMessageDisplay>({
    messages,
    emptyDescription = 'Napisz pierwszą wiadomość - szkoła odpowie tutaj.',
    readOnly = false,
    renderReportAction,
}: ChatMessageListProps<T>) => {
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
                description={
                    readOnly
                        ? 'Kurs nie jest już aktywny, a w tym wątku nie było wiadomości.'
                        : emptyDescription
                }
            />
        );
    }

    const groups = groupChatMessagesByDay(messages);

    return (
        // A scrolling region must be keyboard-reachable, or the conversation above
        // the fold is mouse-only; the role and name explain the tab stop.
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
