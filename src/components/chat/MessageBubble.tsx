import { cn } from '@/lib/cn';

import { formatChatTime } from './chat-time';

interface MessageBubbleProps {
    body: string;
    senderName: string;
    isOwn: boolean;
    createdAt: Date;
}

/**
 * Pojedynczy dymek wiadomosci w watku czatu kursu. Wlasne wiadomosci
 * (`isOwn`) sa wyrownane do prawej i podswietlone kolorem primary; cudze
 * pokazuja imie i nazwisko nadawcy w naglowku dymka.
 */
export const MessageBubble = ({
    body,
    senderName,
    isOwn,
    createdAt,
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
        </div>
    </div>
);
