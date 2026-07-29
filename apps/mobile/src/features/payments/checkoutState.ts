import { type Payment } from './api';

export type CheckoutStage =
    'pending' | 'action-required' | 'success' | 'cancelled' | 'failed';

export type CheckoutView = {
    stage: CheckoutStage;
    title: string;
    description: string;
    /** Whether asking the server again could still change the answer. */
    keepChecking: boolean;
    /** Whether the provider's page is still worth reopening. */
    canReopen: boolean;
};

/**
 * What the app is allowed to tell the learner after a checkout handoff.
 *
 * **The return from the provider proves nothing.** Only the webhook does
 * (`.claude/rules/security.md`), so every sentence here comes from the session
 * the server just re-read - never from the fact that the browser came back.
 * That is why "pending" is a real, expected state with its own copy rather than
 * a flicker on the way to a success screen: a payment that has left the app and
 * not yet been confirmed is genuinely unknown, and saying "gotowe" at that
 * moment would be a promise the platform has not made.
 */
export function getCheckoutView(payment: Payment): CheckoutView {
    switch (payment.status) {
        case 'SUCCEEDED':
            return {
                stage: 'success',
                title: 'Płatność zaksięgowana',
                description:
                    'Dostęp jest już aktywny. Dokument sprzedaży znajdziesz na liście płatności.',
                keepChecking: false,
                canReopen: false,
            };
        case 'REQUIRES_ACTION':
            return {
                stage: 'action-required',
                title: 'Płatność czeka na Ciebie',
                description:
                    'Bank prosi o dokończenie potwierdzenia. Wróć na stronę płatności i dokończ ją.',
                keepChecking: true,
                canReopen: true,
            };
        case 'FAILED':
            return {
                stage: 'failed',
                title: 'Płatność nie doszła do skutku',
                description:
                    payment.failureReason ||
                    'Spróbuj ponownie albo zapłać inną metodą.',
                keepChecking: false,
                canReopen: true,
            };
        case 'CANCELLED':
        case 'EXPIRED':
            return {
                stage: 'cancelled',
                title: 'Płatność przerwana',
                description:
                    'Nic nie zostało pobrane. Możesz zacząć od nowa, kiedy zechcesz.',
                keepChecking: false,
                canReopen: true,
            };
        default:
            return {
                stage: 'pending',
                title: 'Czekamy na potwierdzenie',
                description:
                    'Powrót ze strony płatności nie jest jeszcze potwierdzeniem — czekamy, aż operator potwierdzi transakcję. Zwykle trwa to chwilę.',
                keepChecking: true,
                canReopen: true,
            };
    }
}

/**
 * How long to wait before asking the server again.
 *
 * Backs off so a payment stuck in pending does not hammer the API for as long
 * as the screen stays open, while the common case - confirmed within seconds -
 * still resolves quickly.
 */
export function nextPollDelayMs(attempt: number): number {
    return Math.min(2_000 * 2 ** attempt, 30_000);
}
