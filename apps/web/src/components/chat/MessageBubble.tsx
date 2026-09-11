import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { formatChatTime } from './chat-time';

interface MessageBubbleProps {
    body: string;
    senderName: string;
    isOwn: boolean;
    createdAt: Date;
    /** Report trigger for the other side's message. */
    reportSlot?: ReactNode;
}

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
                {/* Opacity would decide the contrast here, and 70 % white on
                    the primary bubble reads at 3.4:1. The smaller size carries
                    the hierarchy instead. */}
                <span
                    className={cn('text-xs', !isOwn && 'text-muted-foreground')}
                >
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
