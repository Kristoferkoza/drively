import { formatLessonTime, formatPracticeUnits } from './format';

describe('formatLessonTime', () => {
    it('drops the seconds the backend sends', () => {
        expect(formatLessonTime('09:30:00')).toBe('09:30');
    });
});

describe('formatPracticeUnits', () => {
    it('writes a half hour with a Polish decimal comma', () => {
        expect(formatPracticeUnits(1.5)).toBe('1,5 h');
    });

    it('keeps a whole hour whole', () => {
        expect(formatPracticeUnits(2)).toBe('2 h');
        expect(formatPracticeUnits(10)).toBe('10 h');
    });
});
