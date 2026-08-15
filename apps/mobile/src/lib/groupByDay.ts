/**
 * Events bucketed into days, days in date order, each day in start-time order.
 *
 * The learner's calendar and the instructor's agenda carry different event
 * shapes, which is why this was written twice. They only ever need two fields
 * from an event to do the grouping, so the shape is a constraint rather than an
 * import.
 */
export function groupByDay<TEvent extends { date: string; startTime: string }>(
    events: readonly TEvent[],
): { date: string; events: TEvent[] }[] {
    const days = new Map<string, TEvent[]>();

    for (const event of events) {
        const day = days.get(event.date);
        if (day) day.push(event);
        else days.set(event.date, [event]);
    }

    return [...days.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, dayEvents]) => ({
            date,
            events: [...dayEvents].sort((a, b) =>
                a.startTime.localeCompare(b.startTime),
            ),
        }));
}
