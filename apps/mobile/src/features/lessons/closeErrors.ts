import { ApiError } from '@/lib/api/client';
import { firstApiMessage } from '@/lib/api/errorMessage';

/**
 * A sentence the instructor can act on when closing a lesson fails.
 *
 * The lesson services answer with a bare DRF list (`["Można zakończyć tylko
 * zaplanowaną lekcję."]`) rather than `{"detail": ...}`, so the client's generic
 * message would swallow the only line that says what happened - typically that
 * somebody in the office already closed this lesson while the phone held a
 * stale copy.
 */
export function closeErrorMessage(cause: unknown): string {
    const fallback = 'Nie udało się zamknąć jazdy. Spróbuj ponownie.';
    if (!(cause instanceof ApiError)) return fallback;

    const firstSentence = firstApiMessage(cause.data);
    if (firstSentence) return firstSentence;

    if (cause.status === 403) {
        return 'Nie możesz zamknąć tej jazdy. Poproś szkołę o rozliczenie jej z panelu.';
    }
    return cause.message || fallback;
}
