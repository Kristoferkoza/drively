import { type MyCourse } from './api';
import { AWAITING_LESSON_ENTRY_LABEL, describeNextLesson } from './nextLesson';

const lesson = {
    uuid: 'lesson-1',
    status: 'scheduled',
    date: '2026-07-24',
    startTime: '15:30:00',
    endTime: '17:00:00',
    instructorName: 'Marek Zając',
    startLocation: '',
    canReschedule: false,
} as MyCourse['nextLesson'];

describe('describeNextLesson', () => {
    it('gives the time of the lesson the backend picked', () => {
        expect(
            describeNextLesson({
                nextLesson: lesson,
                nextLessonAwaitingSchoolConfirmation: false,
            }),
        ).toBe('24.07.2026, 15:30-17:00');
    });

    it('names the wait instead of a past time once the lesson ended unrecorded', () => {
        expect(
            describeNextLesson({
                nextLesson: lesson,
                nextLessonAwaitingSchoolConfirmation: true,
            }),
        ).toBe(AWAITING_LESSON_ENTRY_LABEL);
    });

    it('has nothing to say without a lesson', () => {
        expect(
            describeNextLesson({
                nextLesson: null,
                nextLessonAwaitingSchoolConfirmation: false,
            }),
        ).toBeNull();
    });
});
