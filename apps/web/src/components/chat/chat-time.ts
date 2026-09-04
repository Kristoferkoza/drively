import { formatDate, formatIsoDate, formatTime } from '@/lib/formatters/date';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * "Dzisiaj" and the written date have to agree on which day it is. Comparing
 * calendar fields read them in whatever zone the process runs in, while the
 * date below is written in Warsaw, so a server on UTC called a message sent at
 * 00:30 Warsaw yesterday's. Both halves now ask the same formatter.
 */
const isSameWarsawDay = (a: Date, b: Date): boolean =>
    formatIsoDate(a) === formatIsoDate(b);

export const formatChatDayLabel = (
    date: Date,
    now: Date = new Date(),
): string => {
    if (isSameWarsawDay(date, now)) return 'Dzisiaj';
    if (isSameWarsawDay(date, new Date(now.getTime() - DAY_MS)))
        return 'Wczoraj';
    return formatDate(date, { long: true });
};

export const formatChatTime = (date: Date): string => formatTime(date);

export const groupChatMessagesByDay = <T extends { createdAt: Date }>(
    messages: T[],
    now: Date = new Date(),
): { dayLabel: string; messages: T[] }[] => {
    const groups: { dayLabel: string; messages: T[] }[] = [];
    for (const message of messages) {
        const dayLabel = formatChatDayLabel(message.createdAt, now);
        const last = groups[groups.length - 1];
        if (last && last.dayLabel === dayLabel) last.messages.push(message);
        else groups.push({ dayLabel, messages: [message] });
    }
    return groups;
};
