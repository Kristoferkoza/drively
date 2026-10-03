// Nominatim's usage policy allows one request per second for the whole
// application, and breaking it gets the server's address blocked, which takes
// school coordinates down with no message. The proxy refuses before calling out.
const SESSION_INTERVAL_MS = 1000;
// Half the policy's sixty a minute, so a burst from several schools at once
// still averages well under the cap.
export const INSTANCE_LIMIT_PER_MINUTE = 30;

const MINUTE_MS = 60_000;

export type GeocodingThrottleVerdict =
    { allowed: true } | { allowed: false; retryAfterSeconds: number };

// ponytail: per-process memory, so each web instance counts on its own; a shared store once the web runs as several.
export const createGeocodingThrottle = (now: () => number = Date.now) => {
    const lastRequestBySession = new Map<string, number>();
    let instanceRequests: number[] = [];

    return (sessionKey: string): GeocodingThrottleVerdict => {
        const at = now();
        instanceRequests = instanceRequests.filter(
            (time) => at - time < MINUTE_MS,
        );
        for (const [key, time] of lastRequestBySession) {
            if (at - time >= SESSION_INTERVAL_MS)
                lastRequestBySession.delete(key);
        }

        const last = lastRequestBySession.get(sessionKey);
        if (last !== undefined) {
            return {
                allowed: false,
                retryAfterSeconds: Math.ceil(
                    (SESSION_INTERVAL_MS - (at - last)) / 1000,
                ),
            };
        }

        const [oldest] = instanceRequests;
        if (
            oldest !== undefined &&
            instanceRequests.length >= INSTANCE_LIMIT_PER_MINUTE
        ) {
            return {
                allowed: false,
                retryAfterSeconds: Math.ceil(
                    (MINUTE_MS - (at - oldest)) / 1000,
                ),
            };
        }

        lastRequestBySession.set(sessionKey, at);
        instanceRequests.push(at);
        return { allowed: true };
    };
};
