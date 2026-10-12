import { type ChatThread } from './api';

export type ThreadGroups = {
    waitingOnUs: ChatThread[];
    answered: ChatThread[];
};

// Threads the backend marks as awaiting a reply go on top, because a queue sorted
// purely by time buries the one unanswered question.
export function groupThreads(threads: readonly ChatThread[]): ThreadGroups {
    const owesReply = (thread: ChatThread) => thread.awaitingReply;

    const byRecency = (a: ChatThread, b: ChatThread) =>
        b.lastMessageAt.localeCompare(a.lastMessageAt);

    return {
        waitingOnUs: threads.filter(owesReply).sort(byRecency),
        answered: threads
            .filter((thread) => !owesReply(thread))
            .sort(byRecency),
    };
}

/** The preview line, trimmed to one row and marked when it is our own. */
export function previewLine(thread: ChatThread): string {
    const body = (thread.lastMessageBody ?? '').replace(/\s+/g, ' ').trim();
    if (!body) return 'Brak wiadomości';

    const clipped = body.length > 80 ? `${body.slice(0, 79)}…` : body;
    return thread.lastMessageIsOwn ? `Ty: ${clipped}` : clipped;
}
