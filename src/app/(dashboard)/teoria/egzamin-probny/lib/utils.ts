export const formatClock = (seconds: number) => {
    const safeSeconds = Math.max(0, seconds);
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds
        .toString()
        .padStart(2, '0')}`;
};

export const getAnswerGridClassName = (answersCount: number) =>
    answersCount <= 2 ? 'sm:grid-cols-2' : 'xl:grid-cols-3';
