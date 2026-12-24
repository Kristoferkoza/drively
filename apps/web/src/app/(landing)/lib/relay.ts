const smooth = (from: number, to: number, value: number) => {
    const part = Math.min(Math.max((value - from) / (to - from), 0), 1);
    return part * part * (3 - 2 * part);
};

/** Scroll positions at which the clock of the scene moves to the next minute. */
const MINUTE_STARTS = [0.08, 0.16, 0.36, 0.52, 0.7];

export type RelayStep = 0 | 1 | 2;

/** What the scene shows at a given scroll position: who holds the record, when, and where. */
export const getRelayFrame = (progress: number) => {
    const step: RelayStep = progress < 0.36 ? 0 : progress < 0.71 ? 1 : 2;

    return {
        step,
        minute: MINUTE_STARTS.filter((start) => progress >= start).length,
        /** Map position, in map widths: 0 is the kerb, 1 the tram, 2 the office. */
        pan: smooth(0.26, 0.44, progress) + smooth(0.62, 0.8, progress),
    };
};
