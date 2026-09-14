import { formatCountPl } from '@/utils/pluralize-pl';

export const schoolCountLabel = (count: number): string =>
    formatCountPl(count, {
        one: 'szkoła jazdy',
        few: 'szkoły jazdy',
        many: 'szkół jazdy',
    });
