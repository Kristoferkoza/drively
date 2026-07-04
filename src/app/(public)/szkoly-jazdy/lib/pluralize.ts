export const schoolCountLabel = (count: number): string => {
    if (count === 1) return '1 szkoła jazdy';
    const lastDigit = count % 10;
    const lastTwo = count % 100;
    if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
        return `${count} szkoły jazdy`;
    }
    return `${count} szkół jazdy`;
};
