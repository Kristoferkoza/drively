import Link from 'next/link';

import { formatChatDayLabel, formatChatTime } from '@/components/chat';
import { Badge } from '@/components/ui/badge';

import { schoolRoutes } from '@/lib/routes';

import type { SchoolChatThread } from '../lib/schemas';

interface ThreadListItemProps {
    schoolUuid: string;
    thread: SchoolChatThread;
}

/**
 * Pojedynczy wiersz skrzynki czatu szkoly - caly wiersz to link do watku.
 */
export const ThreadListItem = ({ schoolUuid, thread }: ThreadListItemProps) => (
    <Link
        href={schoolRoutes.messageThread.format({
            schoolUuid,
            enrollmentUuid: thread.enrollmentUuid,
        })}
        className="hover:bg-muted/50 border-border flex items-center gap-4 rounded-md border p-4 transition-colors"
    >
        <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate font-bold">{thread.studentName}</p>
            <p className="text-muted-foreground truncate text-xs">
                kat. {thread.category}
                {thread.courseLabel && ` · ${thread.courseLabel}`}
            </p>
            <p className="text-muted-foreground truncate text-sm">
                {thread.lastMessageIsOwn && 'Ty: '}
                {thread.lastMessageBody}
            </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="text-muted-foreground text-xs whitespace-nowrap">
                {formatChatDayLabel(thread.lastMessageAt)}
                {', '}
                {formatChatTime(thread.lastMessageAt)}
            </span>
            {thread.unreadCount > 0 && (
                <Badge variant="primary">{thread.unreadCount}</Badge>
            )}
        </div>
    </Link>
);
