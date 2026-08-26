import { renderWithProviders, screen } from '@/test';

import { CourseDetail } from './CourseDetail';
import { type MyCourseDetail } from './api';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

// QA-MOBILE-003: an ended or suspended enrollment 404s on the backend's
// available-slots lookup (get_user_active_course_or_404 only resolves ACTIVE),
// so showing "Umów kolejną jazdę" there sent the learner to a permanent,
// retry-forever "network error" screen for a course that will never book
// again. Web already gates the equivalent card on `status === 'ACTIVE'`
// (CourseLessonBookingCard.tsx); this mirrors that.
const baseCourse: MyCourseDetail = {
    uuid: 'course-1',
    chatUnreadCount: 0,
    category: 'B',
    courseLabel: 'Kurs B',
    status: 'ACTIVE',
    startedAt: '2026-01-01T00:00:00Z',
    nextLessonAt: null,
    school: { name: 'OSK Drively', city: 'Warszawa' },
    instructor: { name: 'Jan Kowalski', phone: null, assigned: true },
    progress: {
        theory: { done: 30, required: 30 },
        firstAid: { done: 4, required: 4 },
        practice: { done: 20, required: 20 },
    },
    payment: null,
};

describe('CourseDetail', () => {
    it('shows "Umów kolejną jazdę" for an active course with an assigned instructor', () => {
        renderWithProviders(<CourseDetail course={baseCourse} />);

        expect(screen.getByText('Umów kolejną jazdę')).toBeTruthy();
    });

    it('hides "Umów kolejną jazdę" for a finished course, even with an instructor still assigned', () => {
        renderWithProviders(
            <CourseDetail course={{ ...baseCourse, status: 'INACTIVE' }} />,
        );

        expect(screen.queryByText('Umów kolejną jazdę')).toBeNull();
    });

    it('hides "Umów kolejną jazdę" for a suspended course', () => {
        renderWithProviders(
            <CourseDetail course={{ ...baseCourse, status: 'SUSPENDED' }} />,
        );

        expect(screen.queryByText('Umów kolejną jazdę')).toBeNull();
    });

    it('hides "Umów kolejną jazdę" for an active course without an assigned instructor', () => {
        renderWithProviders(
            <CourseDetail
                course={{
                    ...baseCourse,
                    instructor: { ...baseCourse.instructor, assigned: false },
                }}
            />,
        );

        expect(screen.queryByText('Umów kolejną jazdę')).toBeNull();
    });
});
