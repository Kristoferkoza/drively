import { type ReactNode } from 'react';

import {
    fetchSchoolStudent,
    type StudentDetail,
} from '@/features/students/api';
import { renderWithProviders, screen } from '@/test';

import SchoolStudentDetailScreen from '../../app/(app)/szkola/kursant/[uuid]';

// The learner's card was a stack of six equally weighted cards; it is now the
// "Tablica" header over one marked card and a set of row groups. These tests
// carry the guards that came with the deleted `MoneyCard` (QA-MOBILE-024 and
// ABAC-03) plus the ones the redesign itself needs: a risk has to say how bad
// it is, and every hour on the screen has to be written in Polish.
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ uuid: 'e-1' }),
    Stack: { Screen: () => null },
}));

jest.mock('@/features/students/api', () => ({
    fetchSchoolStudent: jest.fn(),
}));
// The gate has its own tests; this one is about what the screen says.
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: () => ({ allowed: true, schoolUuid: 'school-1' }),
}));

const mockedFetch = fetchSchoolStudent as jest.MockedFunction<
    typeof fetchSchoolStudent
>;

type Payment = NonNullable<StudentDetail['payment']>;
type Risk = StudentDetail['risks'][number];
type Document = StudentDetail['documents'][number];

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    status: 'SUCCEEDED',
    amount: 4960,
    refundedAmount: 0,
    paidAt: '2026-08-01T10:00:00+02:00',
    refundedAt: null,
    ...overrides,
});

const risk = (overrides: Partial<Risk> = {}): Risk => ({
    id: 'r-1',
    severity: 'HIGH',
    title: 'Brak przypisanego instruktora',
    description: '',
    ...overrides,
});

const doc = (overrides: Partial<Document> = {}): Document => ({
    uuid: 'd-1',
    type: 'PKK',
    typeLabel: 'Profil kandydata na kierowcę',
    status: 'ACCEPTED',
    required: true,
    note: '',
    verifiedAt: null,
    verifiedByName: '',
    ...overrides,
});

const student = (overrides: Partial<StudentDetail> = {}): StudentDetail => ({
    uuid: 'e-1',
    fullName: 'Jan Kowalski',
    email: '',
    phoneNumber: '',
    category: 'B',
    courseLabel: 'Kurs B programowy',
    status: 'ACTIVE',
    startedAt: null,
    lastLessonAt: null,
    nextLessonAt: null,
    instructor: null,
    progress: {
        theory: null,
        firstAid: null,
        practice: { done: 12, required: 30 },
    },
    risks: [],
    documents: [],
    payment: payment(),
    practiceBalance: null,
    ...overrides,
});

describe('school student screen', () => {
    // QA-MOBILE-024: this roster row is always a course payment
    // (`CoursePayment`, mirrored from a `course_enrollment`
    // `CheckoutSession.amount`), already whole zloty, so it must not be
    // divided by 100 the way the rest of the payment module is.
    it('shows the course amount at its real zloty scale, not divided by 100', async () => {
        mockedFetch.mockResolvedValue(
            student({ payment: payment({ amount: 4960 }) }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        // The thousands separator is the non-breaking space `formatPlnAmount`
        // inserts, not a plain one.
        expect(await screen.findByText('4 960,00 zł')).toBeTruthy();
    });

    it('shows a refunded amount at the same real scale', async () => {
        mockedFetch.mockResolvedValue(
            student({
                payment: payment({ amount: 4960, refundedAmount: 500 }),
            }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        expect(await screen.findByText('500,00 zł')).toBeTruthy();
    });

    // ABAC-03: the backend drops the amounts for a reader without the finance
    // capability and keeps the status. A blank there reads as a broken screen,
    // and a zero would be a lie about the school's books.
    it('says amounts are withheld instead of printing a blank', async () => {
        mockedFetch.mockResolvedValue(
            student({
                payment: payment({ amount: null, refundedAmount: null }),
            }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        expect(
            await screen.findByText(
                'Kwoty widzi osoba z dostępem do finansów szkoły.',
            ),
        ).toBeTruthy();
    });

    it('tells a medium risk apart from the low one listed above it', async () => {
        // `build_school_student_risks` appends by category, and inside the
        // lesson block the LOW "Wiele odwołanych jazd" is appended before the
        // MEDIUM "Nieobecność na jeździe". Without a severity of its own each
        // title renders in the same bold type and the order misleads.
        mockedFetch.mockResolvedValue(
            student({
                risks: [
                    risk({
                        id: 'many_cancelled_lessons:lesson',
                        severity: 'LOW',
                        title: 'Wiele odwołanych jazd',
                    }),
                    risk({
                        id: 'lesson_no_show:lesson',
                        severity: 'MEDIUM',
                        title: 'Nieobecność na jeździe',
                    }),
                ],
            }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        expect(await screen.findByText('Wiele odwołanych jazd')).toBeTruthy();
        expect(screen.getByText('Nieobecność na jeździe')).toBeTruthy();
        expect(screen.getByText('Drobne')).toBeTruthy();
        expect(screen.getByText('Ważne')).toBeTruthy();
    });

    it('reads a severity it has never seen as the quiet one', async () => {
        mockedFetch.mockResolvedValue(
            student({ risks: [risk({ severity: 'BRAND_NEW' })] }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        expect(await screen.findByText('Drobne')).toBeTruthy();
    });

    it('writes every hour with a Polish decimal separator', async () => {
        mockedFetch.mockResolvedValue(
            student({
                progress: {
                    theory: { done: 7.5, required: 30 },
                    firstAid: null,
                    practice: { done: 12.5, required: 30 },
                },
                practiceBalance: {
                    requiredUnits: 30,
                    completedUnits: 12.5,
                    scheduledUnits: 0,
                    remainingUnits: 17.5,
                    remainingAfterScheduledUnits: 17.5,
                    completionPercent: 42,
                },
            }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        // A lesson unit is half an hour, so these arrive as decimals. The
        // header stat and the hours column sit on the same screen, so one of
        // them printing "7.5" would put two decimal separators side by side.
        expect(await screen.findByText('12,5 z 30 h')).toBeTruthy();
        expect(screen.getByText('7,5 z 30 h')).toBeTruthy();
        expect(screen.getByText('17,5 h')).toBeTruthy();
        expect(screen.queryByText('7.5 z 30 h')).toBeNull();
    });

    it('leaves out a part the course does not require', async () => {
        // required: 0 is not zero progress, it is a part nobody asked for. A
        // row saying "0 z 0 h" would read as being behind on it.
        mockedFetch.mockResolvedValue(
            student({
                progress: {
                    theory: { done: 0, required: 0 },
                    firstAid: null,
                    practice: { done: 12, required: 30 },
                },
            }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        expect(await screen.findByText('Jan Kowalski')).toBeTruthy();
        expect(screen.queryByText('Teoria')).toBeNull();
    });

    it('reddens the required document its own header counts', async () => {
        mockedFetch.mockResolvedValue(
            student({
                documents: [
                    doc(),
                    doc({
                        uuid: 'd-2',
                        type: 'MEDICAL',
                        typeLabel: 'Orzeczenie lekarskie',
                        status: 'NEEDS_CORRECTION',
                    }),
                ],
            }),
        );

        renderWithProviders(<SchoolStudentDetailScreen />);

        // The count and the red row have to name the same set: the header used
        // to say something was outstanding while every row stayed black.
        expect(await screen.findByText('1 do załatwienia')).toBeTruthy();
        expect(
            String(screen.getByText('Do poprawy').props.className),
        ).toContain('text-destructive');
    });
});
