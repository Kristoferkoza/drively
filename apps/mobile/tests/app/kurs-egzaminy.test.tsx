import { within } from '@testing-library/react-native';

import {
    fetchCourseExams,
    fetchMyCourse,
    updateStateExam,
    type CourseExam,
    type MyCourseDetail,
} from '@/features/courses/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import CourseExamsScreen from '../../app/(app)/kurs/[uuid]/egzaminy';

/**
 * This screen absorbed CourseExamCard and StateExamForm, and these pin what the
 * two carried plus what the rebuild has to keep true.
 *
 * The one that cost a review is `resultNote`. The learner types it into the
 * form on this very screen, where the field is "Notatka" and the placeholder is
 * "Np. WORD Kraków", so it is normally the exam centre: a booked date that does
 * not print it back can only be read by reopening the form that wrote it.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    useLocalSearchParams: () => ({ uuid: 'course-1' }),
}));

jest.mock('@/features/courses/api', () => ({
    fetchCourseExams: jest.fn(),
    fetchMyCourse: jest.fn(),
    createStateExam: jest.fn(),
    updateStateExam: jest.fn(),
}));

const mockedFetchCourseExams = fetchCourseExams as jest.MockedFunction<
    typeof fetchCourseExams
>;
const mockedFetchMyCourse = fetchMyCourse as jest.MockedFunction<
    typeof fetchMyCourse
>;
const mockedUpdateStateExam = updateStateExam as jest.MockedFunction<
    typeof updateStateExam
>;

const COURSE: MyCourseDetail = {
    uuid: 'course-1',
    chatUnreadCount: 0,
    category: 'B',
    courseLabel: 'Kurs kategorii B',
    status: 'ACTIVE',
    startedAt: '2026-06-01T08:00:00+02:00',
    nextLessonAwaitingSchoolConfirmation: false,
    school: { name: 'OSK Podgórze', city: 'Kraków' },
    instructor: { name: 'Anna Nowak', phone: null, assigned: true },
    progress: {
        theory: { done: 30, required: 30 },
        firstAid: { done: 4, required: 4 },
        practice: { done: 12, required: 30 },
    },
    payment: null,
};

const exam = (overrides: Partial<CourseExam> = {}): CourseExam => ({
    uuid: 'exam-1',
    examKind: 'STATE',
    examType: 'THEORY',
    label: 'Egzamin WORD teoretyczny',
    status: 'SCHEDULED',
    scheduledAt: '2026-09-10T09:00:00+02:00',
    theoryPoints: null,
    practicePassed: null,
    resultNote: '',
    ...overrides,
});

const PRACTICAL = exam({
    uuid: 'practical',
    examType: 'PRACTICAL',
    label: 'Egzamin WORD praktyczny',
    scheduledAt: '2026-09-24T09:00:00+02:00',
    resultNote: 'WORD Wieliczka',
});

describe('CourseExamsScreen', () => {
    beforeEach(() => {
        // Monday 31 August 2026, 10:00 on the Warsaw clock. Fixed, because the
        // countdown on the hero card is read off it.
        jest.useFakeTimers({
            now: new Date('2026-08-31T08:00:00Z'),
            doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'],
        });
        mockedFetchMyCourse.mockResolvedValue(COURSE);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('prints the exam centre on every booked date, not only the nearest', async () => {
        mockedFetchCourseExams.mockResolvedValue([
            exam({ resultNote: 'WORD Kraków' }),
            PRACTICAL,
        ]);

        renderWithProviders(<CourseExamsScreen />);

        expect(await screen.findByText('WORD Kraków')).toBeTruthy();
        // The second date is a row under "Pozostałe terminy", and the note has
        // to survive the trip from card to row.
        expect(screen.getByText('WORD Wieliczka')).toBeTruthy();
        expect(
            screen.getByLabelText(/Egzamin WORD praktyczny\. WORD Wieliczka/),
        ).toBeTruthy();
    });

    it('counts the days to the nearest date and keeps the date under the count', async () => {
        mockedFetchCourseExams.mockResolvedValue([PRACTICAL, exam()]);

        renderWithProviders(<CourseExamsScreen />);

        // Ranked, not the flat order the endpoint answered in.
        const hero = within(await screen.findByTestId('next-exam'));
        expect(hero.getByText('Egzamin za 10 dni')).toBeTruthy();
        expect(hero.getByText('czwartek, 10.09.2026, 09:00')).toBeTruthy();
    });

    it('does not call a date already behind the nearest upcoming exam', async () => {
        mockedFetchCourseExams.mockResolvedValue([
            exam({ scheduledAt: '2026-08-25T08:00:00+02:00' }),
        ]);

        renderWithProviders(<CourseExamsScreen />);

        // Still SCHEDULED until the school records a result, so the status is
        // untouched; only the label stops promising it is ahead.
        expect(await screen.findByText('Termin minął')).toBeTruthy();
        expect(screen.getByText('wtorek, 25.08.2026, 08:00')).toBeTruthy();
        expect(screen.queryByText(/Egzamin za/)).toBeNull();
    });

    it('keeps the theory score and calls a cancelled exam "odwołany"', async () => {
        mockedFetchCourseExams.mockResolvedValue([
            exam({
                uuid: 'passed',
                status: 'PASSED',
                theoryPoints: 68,
                scheduledAt: '2026-08-20T09:00:00+02:00',
                resultNote: 'WORD Kraków',
            }),
            exam({
                uuid: 'cancelled',
                status: 'CANCELLED',
                scheduledAt: '2026-08-18T09:00:00+02:00',
            }),
        ]);

        renderWithProviders(<CourseExamsScreen />);

        expect(await screen.findByText('Zdany · Wynik: 68/74')).toBeTruthy();
        expect(screen.getByText('20.08.2026, 09:00')).toBeTruthy();
        // Web parity: the map the absorbed card kept had drifted to "Anulowany".
        expect(screen.getByText('Odwołany')).toBeTruthy();
        expect(screen.queryByText('Anulowany')).toBeNull();
        // The note belongs to the record too.
        expect(screen.getByText('WORD Kraków')).toBeTruthy();
    });

    it('leaves an internal exam alone, because it is the school assessment', async () => {
        mockedFetchCourseExams.mockResolvedValue([
            exam({
                examKind: 'INTERNAL',
                label: 'Egzamin wewnętrzny teoretyczny',
            }),
        ]);

        renderWithProviders(<CourseExamsScreen />);

        expect(
            await screen.findByText('Egzamin wewnętrzny teoretyczny'),
        ).toBeTruthy();
        expect(screen.queryByText('Zmień termin')).toBeNull();
    });

    it('moves the date the learner tapped, not the one above it', async () => {
        mockedUpdateStateExam.mockResolvedValue({});
        mockedFetchCourseExams.mockResolvedValue([
            exam({ resultNote: 'WORD Kraków' }),
            PRACTICAL,
        ]);

        renderWithProviders(<CourseExamsScreen />);

        fireEvent.press(
            await screen.findByLabelText(/Egzamin WORD praktyczny/),
        );

        // The form seeds from the exam being moved, and the Warsaw wall clock
        // is what goes back to the API.
        expect(
            screen.getByText('Przenosisz: Egzamin WORD praktyczny'),
        ).toBeTruthy();
        fireEvent.press(screen.getByText('Zapisz nowy termin'));

        await waitFor(() =>
            expect(mockedUpdateStateExam).toHaveBeenCalledWith(
                'course-1',
                'practical',
                {
                    examKind: 'STATE',
                    examType: 'PRACTICAL',
                    scheduledAt: '2026-09-24T09:00',
                    resultNote: 'WORD Wieliczka',
                },
            ),
        );
    });

    it('says there is nothing yet and still offers the form', async () => {
        mockedFetchCourseExams.mockResolvedValue([]);

        renderWithProviders(<CourseExamsScreen />);

        expect(await screen.findByText('Brak egzaminów')).toBeTruthy();
        expect(screen.getByText('Dodaj termin WORD')).toBeTruthy();
    });

    it('keeps the course on screen when the exams fail to load', async () => {
        mockedFetchCourseExams.mockRejectedValue(new Error('boom'));

        renderWithProviders(<CourseExamsScreen />);

        expect(
            await screen.findByText('Nie udało się wczytać egzaminów.'),
        ).toBeTruthy();
        expect(screen.getByText('Spróbuj ponownie')).toBeTruthy();
        // The header sits outside QueryState, so the reader can still tell
        // which course failed to load.
        expect(await screen.findByText('Kurs kategorii B')).toBeTruthy();
    });
});
