import type { ReactNode } from 'react';

import type { ChatMessage } from '@/lib/chat/schemas';
import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

import { formatChatTime } from './chat-time';

interface MessageBubbleProps {
    body: string;
    senderName: string;
    senderRole: ChatMessage['senderRole'];
    isOwn: boolean;
    createdAt: Date;
    /** Report trigger for the other side's message. */
    reportSlot?: ReactNode;
}

// The school's word looks the same to the learner and to a colleague.
const RECEIVED: Record<
    ChatMessage['senderRole'],
    { tone: string; caption: string | null }
> = {
    staff: { tone: 'bg-primary/10', caption: 'Szkoła' },
    student: { tone: 'bg-muted', caption: null },
};

export const MessageBubble = ({
    body,
    senderName,
    senderRole,
    isOwn,
    createdAt,
    reportSlot,
}: MessageBubbleProps) => {
    const received = isOwn ? null : safeGet(RECEIVED, senderRole);
    return (
        <div className={cn('flex', isOwn && 'justify-end')}>
            <div
                className={cn(
                    'max-w-[80%] rounded-lg p-3 text-sm',
                    isOwn && 'bg-primary text-primary-foreground',
                    received?.tone,
                )}
            >
                <div className="mb-1 flex items-center gap-2">
                    {!isOwn && <span className="font-bold">{senderName}</span>}
                    {received?.caption && (
                        <span className="text-xs">{received.caption}</span>
                    )}
                    {/* Opacity would decide the contrast here, and 70 % white on
                    the primary bubble reads at 3.4:1. The smaller size carries
                    the hierarchy instead. */}
                    <span
                        className={cn(
                            'text-xs',
                            !isOwn && 'text-muted-foreground',
                        )}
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
};
