import { renderWithProviders, screen } from '@/test';

import { MoneyCard } from './MoneyCard';
import { type StudentDetail } from './api';

type Payment = NonNullable<StudentDetail['payment']>;

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    status: 'SUCCEEDED',
    amount: 4960,
    refundedAmount: 0,
    paidAt: '2026-08-01T10:00:00+02:00',
    refundedAt: null,
    ...overrides,
});

const student = (overrides: Partial<StudentDetail> = {}): StudentDetail => ({
    uuid: 's-1',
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

describe('MoneyCard', () => {
    // QA-MOBILE-024: this roster row is always a course payment
    // (`CoursePayment`, mirrored from a `course_enrollment`
    // `CheckoutSession.amount`), already whole zloty, so it must not be
    // divided by 100 the way the rest of the payment module is.
    it('shows the course amount at its real zloty scale, not divided by 100', () => {
        renderWithProviders(
            <MoneyCard
                student={student({ payment: payment({ amount: 4960 }) })}
            />,
        );

        expect(screen.getByText('4960,00 zł')).toBeTruthy();
    });

    it('shows a refunded amount at the same real scale', () => {
        renderWithProviders(
            <MoneyCard
                student={student({
                    payment: payment({ amount: 4960, refundedAmount: 500 }),
                })}
            />,
        );

        expect(screen.getByText('500,00 zł')).toBeTruthy();
    });

    it('says amounts are withheld instead of printing a blank', () => {
        renderWithProviders(
            <MoneyCard
                student={student({
                    payment: payment({ amount: null, refundedAmount: null }),
                })}
            />,
        );

        expect(
            screen.getByText(
                'Kwoty widzi osoba z dostępem do finansów szkoły.',
            ),
        ).toBeTruthy();
    });
});
