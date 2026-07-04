const DAY_FORMATTER = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' });
const TIME_FORMATTER = new Intl.DateTimeFormat('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
});

const isSameDay = (a: Date, b: Date): boolean =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

export const formatChatDayLabel = (
    date: Date,
    now: Date = new Date(),
): string => {
    if (isSameDay(date, now)) return 'Dzisiaj';
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (isSameDay(date, yesterday)) return 'Wczoraj';
    return DAY_FORMATTER.format(date);
};

export const formatChatTime = (date: Date): string =>
    TIME_FORMATTER.format(date);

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
