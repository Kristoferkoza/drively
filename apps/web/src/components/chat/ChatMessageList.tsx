'use client';

import { useEffect, useRef } from 'react';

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
}

/**
 * Lista wiadomosci watku czatu, pogrupowana wg dnia z auto-scrollem na dol
 * przy pojawieniu sie nowych wiadomosci (polling lub wlasna wysylka).
 */
export const ChatMessageList = ({
    messages,
    emptyDescription = 'Napisz pierwszą wiadomość - szkoła odpowie tutaj.',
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
        <div
            ref={scrollContainerRef}
            className="max-h-[55vh] space-y-4 overflow-y-auto"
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
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};
