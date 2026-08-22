import type { NearestAvailability } from '@/components/school-search/schemas';

import { formatDate, formatDayMonth } from '@/lib/formatters/date';

/**
 * What the result card says about getting a lesson (L26-DISC-02).
 *
 * Two answers, and the second one is the common case: most schools in the index
 * came from the public register, have no Drively account and publish no
 * schedule at all. Saying "brak terminów" there would read as a fault of the
 * school rather than of our data, so the card names the next step instead.
 */
export type AvailabilityLabel =
    | { kind: 'slot'; text: string; freshness: string | null }
    | { kind: 'ask'; text: string };

export function describeAvailability(
    availability: NearestAvailability | null,
): AvailabilityLabel {
    if (!availability) {
        return { kind: 'ask', text: 'Zapytaj szkołę o wolny termin' };
    }

    return {
        kind: 'slot',
        text: `Wolny termin: ${formatDayMonth(availability.date)}, ${availability.startsAt}`,
        freshness: describeFreshness(availability.scheduleUpdatedAt),
    };
}

// A date is only worth as much as the schedule behind it: an hour offered from a
// grid nobody has touched in a month is a guess. The card says when the school
// last moved it, and stays silent rather than implying freshness it cannot prove.
function describeFreshness(scheduleUpdatedAt: string | null): string | null {
    if (!scheduleUpdatedAt) return null;
    // Empty fallback, not the default dash: an unparseable timestamp means we
    // say nothing, rather than printing "grafik z -".
    const formatted = formatDate(scheduleUpdatedAt, { fallback: '' });
    return formatted ? `grafik z ${formatted}` : null;
}
