import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { formatChatTime } from './chat-time';

interface MessageBubbleProps {
    body: string;
    senderName: string;
    isOwn: boolean;
    createdAt: Date;
    /** Report trigger for the other side's message (QA-STORE-005/D1). */
    reportSlot?: ReactNode;
}

/**
 * One message bubble in a course chat thread. Own messages (`isOwn`) are
 * right-aligned and tinted with the primary colour; everyone else's carry the
 * sender's full name in the bubble header.
 */
export const MessageBubble = ({
    body,
    senderName,
    isOwn,
    createdAt,
    reportSlot,
}: MessageBubbleProps) => (
    <div className={cn('flex', isOwn && 'justify-end')}>
        <div
            className={cn(
                'max-w-[80%] rounded-lg p-3 text-sm',
                isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted',
            )}
        >
            <div className="mb-1 flex items-center gap-2">
                {!isOwn && <span className="font-bold">{senderName}</span>}
                <span className="text-xs opacity-70">
                    {formatChatTime(createdAt)}
                </span>
            </div>
            <p className="wrap-break-word whitespace-pre-wrap">{body}</p>
            {!isOwn && reportSlot && (
                <div className="mt-1 flex justify-end">{reportSlot}</div>
            )}
        </div>
    </div>
);
