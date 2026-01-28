/**
 * Validate "HH:mm" without regex (security-friendly).
 */
export const isTimeHHmm = (s: string) => {
    if (s.length !== 5) return false;

    const c0 = s.charCodeAt(0);
    const c1 = s.charCodeAt(1);
    const c2 = s.charCodeAt(2);
    const c3 = s.charCodeAt(3);
    const c4 = s.charCodeAt(4);

    const isDigit = (c: number) => c >= 48 && c <= 57;

    // "HH:mm" => [0-9][0-9]:[0-9][0-9]
    if (
        !isDigit(c0) ||
        !isDigit(c1) ||
        c2 !== 58 ||
        !isDigit(c3) ||
        !isDigit(c4)
    ) {
        return false;
    }

    const hh = (c0 - 48) * 10 + (c1 - 48);
    const mm = (c3 - 48) * 10 + (c4 - 48);

    if (hh < 0 || hh > 23) return false;
    if (mm < 0 || mm > 59) return false;

    return true;
};

/**
 * Convert validated "HH:mm" to minutes since midnight.
 */
export const timeToMinutes = (t: string) => {
    const hh = (t.charCodeAt(0) - 48) * 10 + (t.charCodeAt(1) - 48);
    const mm = (t.charCodeAt(3) - 48) * 10 + (t.charCodeAt(4) - 48);
    return hh * 60 + mm;
};

/**
 * Check whether sorted time ranges overlap.
 * NOTE: Avoids arr[i] indexing to satisfy strict security scanners.
 */
export const hasOverlapsInSortedRanges = <T>(
    sorted: readonly T[],
    getFrom: (v: T) => string,
    getTo: (v: T) => string,
) => {
    const [first, ...rest] = sorted;
    if (!first) return false;

    let prevEnd = timeToMinutes(getTo(first));
    for (const item of rest) {
        const nextStart = timeToMinutes(getFrom(item));
        if (prevEnd > nextStart) return true;
        prevEnd = timeToMinutes(getTo(item));
    }
    return false;
};
