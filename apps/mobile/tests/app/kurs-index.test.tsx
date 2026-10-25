import { router } from 'expo-router';

import { fetchMyCourse, type MyCourseDetail } from '@/features/courses/api';
import { fireEvent, renderWithProviders, screen } from '@/test';

import CourseDetailScreen from '../../app/(app)/kurs/[uuid]/index';

// The booking card needs an ACTIVE course, as on the web (CourseLessonBookingCard.tsx): an
// ended or suspended one 404s on the slots lookup and would retry forever. Each negative
// case first awaits the sentence that replaces the button, since loading also looks absent.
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
    chatCanSend: true,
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
    installments: { installments: [] },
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

        // The header stat and the "Praktyka" row report the same numbers as the same string;
        // asserting the count catches a fix applied to only one of them.
        expect(await screen.findAllByText('20,5 z 30 h')).toHaveLength(2);
    });

    it('names the amount paid online and writes it with the shared money formatter', async () => {
        renderCourse({
            payment: {
                status: 'SUCCEEDED',
                amount: 4800,
                refundedAmount: 0,
            },
        });

        expect(await screen.findByText('4 800,00 zł')).toBeTruthy();
        // The web's label: the amount is what the checkout took, not the course price.
        expect(screen.getByText('Zapłacono online')).toBeTruthy();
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

    it('lists the instalments agreed with the school, in the state the backend gives them', async () => {
        const installment = { amount: 1200, isPaid: false, isOverdue: false };
        renderCourse({
            installments: {
                installments: [
                    {
                        ...installment,
                        uuid: 'i-1',
                        dueOn: '2026-09-01',
                        isPaid: true,
                    },
                    {
                        ...installment,
                        uuid: 'i-2',
                        dueOn: '2026-10-01',
                        isOverdue: true,
                    },
                    { ...installment, uuid: 'i-3', dueOn: '2026-11-01' },
                ],
            },
        });

        expect(await screen.findByText('Rata do 01.09.2026')).toBeTruthy();
        expect(screen.getByText('wpłacono')).toBeTruthy();
        expect(screen.getByText('Rata do 01.10.2026')).toBeTruthy();
        expect(screen.getByText('po terminie')).toBeTruthy();
        expect(screen.getByText('Rata do 01.11.2026')).toBeTruthy();
        expect(screen.getByText('do zapłaty')).toBeTruthy();
        expect(screen.getAllByText('1 200,00 zł')).toHaveLength(3);
        // Without a Drively checkout, the schedule is the payment.
        expect(screen.queryByText('Brak płatności')).toBeNull();
    });

    it('says there is no payment when there is neither a checkout nor a schedule', async () => {
        renderCourse();

        expect(await screen.findByText('Brak płatności')).toBeTruthy();
    });
});

describe('CourseDetailScreen school contact', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('writes to the school in the course thread while the learner can', async () => {
        renderCourse({
            chatCanSend: true,
            school: { ...baseCourse.school, email: 'biuro@drively.test' },
        });

        fireEvent.press(await screen.findByText('Napisz do szkoły'));

        expect(router.push).toHaveBeenCalledWith('/kurs/course-1/wiadomosci');
        expect(screen.queryByText('Napisz e-mail')).toBeNull();
    });

    it('falls back to e-mail, named as such, once the thread is read-only', async () => {
        renderCourse({
            chatCanSend: false,
            school: { ...baseCourse.school, email: 'biuro@drively.test' },
        });

        expect(await screen.findByText('Napisz e-mail')).toBeTruthy();
        expect(screen.queryByText('Napisz do szkoły')).toBeNull();
    });
});
