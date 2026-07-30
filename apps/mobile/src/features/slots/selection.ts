import { type ProposedDay, type SlotToCommit } from './api';

/** A slot is identified by its day and start; nothing else can repeat. */
export function slotKey(date: string, startTime: string): string {
    return `${date}T${startTime}`;
}

/**
 * Every proposed slot, pre-selected.
 *
 * The panel starts from nothing and asks the instructor to build a grid. On a
 * phone that is backwards: the backend already worked out what fits their
 * availability, so the fast path is deselecting the few they do not want. An
 * instructor standing between lessons has time for "not that one", not for
 * assembling a week.
 */
export function selectAll(days: readonly ProposedDay[]): Set<string> {
    const selected = new Set<string>();
    for (const day of days) {
        for (const slot of day.slots) {
            selected.add(slotKey(day.date, slot.startTime));
        }
    }
    return selected;
}

export function toggle(selected: Set<string>, key: string): Set<string> {
    const next = new Set(selected);
    if (next.has(key)) {
        next.delete(key);
    } else {
        next.add(key);
    }
    return next;
}

/** Selected slots in the shape the commit endpoint takes. */
export function toCommitPayload(
    days: readonly ProposedDay[],
    selected: Set<string>,
): SlotToCommit[] {
    const payload: SlotToCommit[] = [];
    for (const day of days) {
        for (const slot of day.slots) {
            if (!selected.has(slotKey(day.date, slot.startTime))) continue;
            payload.push({
                date: day.date,
                startTime: slot.startTime,
                endTime: slot.endTime,
                durationMinutes: slot.durationMinutes,
            });
        }
    }
    return payload;
}

/** The backend refuses more than 120 slots in one write. */
export const MAX_SLOTS_PER_COMMIT = 120;

/**
 * Whether this selection can be sent, and what to say when it cannot.
 *
 * Both limits mirror the backend's own: nothing selected is rejected there too,
 * and so is a batch over 120. Checking here costs no round trip and no rejected
 * write on a connection that may be a phone in a car.
 */
export function validateSelection(count: number): string | null {
    if (count === 0) return 'Zaznacz co najmniej jeden termin.';
    if (count > MAX_SLOTS_PER_COMMIT) {
        return `Jednorazowo możesz zapisać ${MAX_SLOTS_PER_COMMIT} terminów. Odznacz ${
            count - MAX_SLOTS_PER_COMMIT
        } albo zapisz krótszy zakres.`;
    }
    return null;
}
