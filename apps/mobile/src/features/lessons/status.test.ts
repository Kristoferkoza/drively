import { getLessonStatusBadge } from './status';

describe('getLessonStatusBadge', () => {
    it('covers every status the backend can send', () => {
        // DrivingLessonStatus has exactly these six members; a status without a
        // label would reach the screen as a raw enum value.
        const statuses = [
            'proposed',
            'scheduled',
            'completed',
            'cancelled',
            'expired',
            'no_show',
        ];

        for (const status of statuses) {
            expect(getLessonStatusBadge(status).label).not.toBe(status);
        }
    });

    it('separates a proposal from a confirmed lesson', () => {
        // A proposal is still waiting on the learner, so it must not read like
        // a booked slot the instructor should drive to.
        expect(getLessonStatusBadge('proposed').variant).toBe('warning');
        expect(getLessonStatusBadge('scheduled').variant).toBe('pending');
    });

    it('degrades an unknown status instead of crashing', () => {
        expect(getLessonStatusBadge('rescheduled_twice')).toEqual({
            label: 'rescheduled_twice',
            variant: 'default',
        });
    });
});
