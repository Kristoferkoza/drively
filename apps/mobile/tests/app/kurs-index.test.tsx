import { fetchMyCourse, type MyCourseDetail } from '@/features/courses/api';
import { renderWithProviders, screen } from '@/test';

import CourseDetailScreen from '../../app/(app)/kurs/[uuid]/index';

// This screen absorbed `CourseDetail`, so the behaviour that component carried
// moves here rather than being deleted with it. The four booking-gate cases are
// QA-MOBILE-003 verbatim: an ended or suspended enrollment 404s on the
// backend's available-slots lookup (`get_user_active_course_or_404` only
// resolves ACTIVE), so offering "Umów kolejną jazdę" there sent the learner to
// a permanent, retry-forever "network error" for a course that will never book
// again. Web gates the equivalent card on `status === 'ACTIVE'`
// (CourseLessonBookingCard.tsx); this mirrors that.
//
// One thing had to get stricter in the move. The component test was
// synchronous, so `queryByText(...)).toBeNull()` could only mean "absent". This
// one renders a query, where "absent" is also what a still-loading screen looks
// like, so every negative case first awaits the sentence that replaces the
// button. That sentence is the other half of the fix: the old screen dropped
// the button silently and never said why.
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ uuid: 'course-1' }),
    Stack: { Screen: () => null },
    router: { push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/features/courses/api', () => ({
    fetchMyCourse: jest.fn(),
}));

const mockedFetchMyCourse = fetchMyCourse as jest.MockedFunction<
    typeof fetchMyCourse
>;

const baseCourse: MyCourseDetail = {
    uuid: 'course-1',
    chatUnreadCount: 0,
    category: 'B',
    courseLabel: 'Kurs B',
    status: 'ACTIVE',
    startedAt: '2026-01-01T00:00:00Z',
    nextLessonAwaitingSchoolConfirmation: false,
    school: { name: 'OSK Drively', city: 'Warszawa' },
    instructor: { name: 'Jan Kowalski', phone: null, assigned: true },
    progress: {
        theory: { done: 30, required: 30 },
        firstAid: { done: 4, required: 4 },
        practice: { done: 20, required: 20 },
    },
    payment: null,
};

const renderCourse = (overrides: Partial<MyCourseDetail> = {}) => {
    mockedFetchMyCourse.mockResolvedValue({ ...baseCourse, ...overrides });
    renderWithProviders(<CourseDetailScreen />);
};

describe('CourseDetailScreen booking gate', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('offers "Umów kolejną jazdę" for an active course with an assigned instructor', async () => {
        renderCourse();

        expect(await screen.findByText('Umów kolejną jazdę')).toBeTruthy();
    });

    it('hides "Umów kolejną jazdę" for a finished course, even with an instructor still assigned', async () => {
        renderCourse({ status: 'INACTIVE' });

        expect(
            await screen.findByText(
                'Kurs jest zakończony, więc nie umówisz już jazdy.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText('Umów kolejną jazdę')).toBeNull();
    });

    it('hides "Umów kolejną jazdę" for a suspended course', async () => {
        renderCourse({ status: 'SUSPENDED' });

        expect(
            await screen.findByText(
                'Kurs jest zawieszony, więc nie umówisz teraz jazdy.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText('Umów kolejną jazdę')).toBeNull();
    });

    it('hides "Umów kolejną jazdę" for an active course without an assigned instructor', async () => {
        renderCourse({
            instructor: { ...baseCourse.instructor, assigned: false },
        });

        expect(
            await screen.findByText(
                'Jazdy będzie można umawiać, kiedy szkoła przypisze instruktora.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText('Umów kolejną jazdę')).toBeNull();
    });
});

describe('CourseDetailScreen course facts', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('names the wait instead of a past time for a lesson that ended unrecorded', async () => {
        renderCourse({
            nextLesson: {
                uuid: 'lesson-1',
                status: 'scheduled',
                date: '2026-09-24',
                startTime: '10:00:00',
                endTime: '11:30:00',
                instructorName: 'Jan Kowalski',
                startLocation: '',
                canReschedule: false,
            },
            nextLessonAwaitingSchoolConfirmation: true,
        });

        expect(await screen.findByText('Czeka na wpis')).toBeTruthy();
        expect(screen.queryByText('24.09.2026, 10:00-11:30')).toBeNull();
    });

    it('names the instructor while the assignment is still pending', async () => {
        renderCourse({
            instructor: { ...baseCourse.instructor, assigned: false },
        });

        expect(await screen.findByText('Jan Kowalski')).toBeTruthy();
        expect(screen.getByText('Oczekuje')).toBeTruthy();
    });

    it('reads a requirement of zero as not applicable, with no progress bar', async () => {
        // Art. 23a: a learner who already passed the state theory exam owes no
        // theory hours, which is not the same as having driven none of them.
        renderCourse({
            progress: {
                ...baseCourse.progress,
                theory: { done: 0, required: 0 },
            },
        });

        expect(await screen.findByText('nie dotyczy')).toBeTruthy();
        expect(screen.queryByText('0 z 0 h')).toBeNull();
    });

    it('writes the hours with a Polish decimal comma in both places that say them', async () => {
        renderCourse({
            progress: {
                ...baseCourse.progress,
                practice: { done: 20.5, required: 30 },
            },
        });

        // The header stat and the "Praktyka" progress row report the same two
        // numbers, so they have to report them as the same string. One of them
        // used to read "20.5 / 30 godz.", which disagreed both with the row
        // beside it and with the sibling Jazdy screen. Asserting the count is
        // what catches a half-applied fix: repair one and leave the other, and
        // this drops to a single match.
        expect(await screen.findAllByText('20,5 z 30 h')).toHaveLength(2);
    });

    it('writes the payment amount with the shared money formatter', async () => {
        renderCourse({
            payment: {
                status: 'SUCCEEDED',
                amount: 4800,
                refundedAmount: 0,
            },
        });

        expect(await screen.findByText('4 800,00 zł')).toBeTruthy();
    });

    it('says a rejected payment in one gender, agreeing with "płatność"', async () => {
        renderCourse({
            payment: { status: 'FAILED', amount: 4800, refundedAmount: 0 },
        });

        expect(await screen.findByText('Odrzucona')).toBeTruthy();
    });

    it('shows the refunded amount only once there is one', async () => {
        renderCourse({
            payment: {
                status: 'PARTIALLY_REFUNDED',
                amount: 4800,
                refundedAmount: 800,
            },
        });

        expect(await screen.findByText('Zwrócono')).toBeTruthy();
        expect(screen.getByText('800,00 zł')).toBeTruthy();
    });
});
