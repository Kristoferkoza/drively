import { type HourBalance, type ServiceOrder } from './api';

/** Hours with a Polish decimal comma; whole numbers stay whole. */
export function formatUnits(units: number, unitLabel: string): string {
    const rounded = Math.round(units * 10) / 10;
    return `${String(rounded).replace('.', ',')} ${unitLabel || 'h'}`;
}

type Presentation = {
    label: string;
    variant: 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';
};

// Keys are the backend enum lower-cased, exactly as `get_status` sends it
// (DrivingHourBalanceStatus: ACTIVE / USED_UP / CANCELLED). A key that is not one
// of these falls through to the raw value, which is how "used_up" reached the
// screen verbatim.
const BALANCE_STATUS: Record<string, Presentation> = {
    active: { label: 'Aktywne', variant: 'success' },
    used_up: { label: 'Wykorzystane', variant: 'secondary' },
    cancelled: { label: 'Anulowane', variant: 'secondary' },
};

export function getBalanceStatus(status: string): Presentation {
    return (
        BALANCE_STATUS[status.toLowerCase()] ?? {
            label: status,
            variant: 'secondary',
        }
    );
}

// Keys are the backend enum verbatim (SchoolServiceOrderFulfillmentStatus:
// PENDING / IN_PROGRESS / COMPLETED / CANCELLED, sent as a passthrough CharField).
// The old "FULFILLED" key never matched, so a completed order showed the raw
// "COMPLETED" instead of its label.
const ORDER_FULFILLMENT: Record<string, Presentation> = {
    PENDING: { label: 'Oczekuje na realizację', variant: 'pending' },
    IN_PROGRESS: { label: 'W realizacji', variant: 'pending' },
    COMPLETED: { label: 'Zrealizowana', variant: 'success' },
    CANCELLED: { label: 'Anulowana', variant: 'secondary' },
};

export function getOrderStatus(order: ServiceOrder): Presentation {
    return (
        ORDER_FULFILLMENT[order.fulfillmentStatus.toUpperCase()] ?? {
            label: order.fulfillmentStatus,
            variant: 'secondary',
        }
    );
}

/**
 * The sentence under a balance, spelling out where the hours went.
 *
 * "Available" alone is the number that starts support tickets: a learner with
 * ten hours bought, six driven and two booked sees two free and is certain
 * something was stolen. Naming the booked ones is the whole explanation.
 */
export function describeBalance(balance: HourBalance): string {
    const parts = [
        `${formatUnits(balance.availableUnits, balance.unitLabel)} do umówienia`,
    ];

    if (balance.scheduledUnits > 0) {
        parts.push(
            `${formatUnits(
                balance.scheduledUnits,
                balance.unitLabel,
            )} już zarezerwowane`,
        );
    }
    if (balance.usedUnits > 0) {
        parts.push(
            `${formatUnits(balance.usedUnits, balance.unitLabel)} wyjeżdżone`,
        );
    }

    return parts.join(' · ');
}

/**
 * Balances worth showing at the top: the ones with hours still to book.
 *
 * A depleted or expired pool is history and reads as such, but it is not
 * hidden - a learner asking "where did my package go" needs to find it.
 */
export function splitBalances(balances: readonly HourBalance[]): {
    active: HourBalance[];
    closed: HourBalance[];
} {
    const isOpen = (balance: HourBalance) =>
        balance.status.toLowerCase() === 'active' && balance.availableUnits > 0;

    return {
        active: balances.filter(isOpen),
        closed: balances.filter((balance) => !isOpen(balance)),
    };
}
