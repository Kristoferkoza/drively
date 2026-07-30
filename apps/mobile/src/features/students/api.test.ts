import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import { fetchSchoolStudent, fetchSchoolStudents, studentSchema } from './api';

// Shape the backend serializer returns: practice done/required are Decimal
// strings, plus many fields the list card does not render.
const RAW_STUDENT = {
    uuid: 'e-1',
    studentUuid: 'u-1',
    fullName: 'Jan Kowalski',
    firstName: 'Jan',
    lastName: 'Kowalski',
    email: 'jan@example.com',
    phoneNumber: '',
    category: 'B',
    courseLabel: 'Kurs kat. B',
    status: 'ACTIVE',
    nextLessonAt: '2026-07-20T09:00:00Z',
    totalPrice: 2000,
    instructor: { name: 'Anna Nowak' },
    payment: { status: 'MISSING', amount: 2000, paidAt: null },
    lessons: { scheduled: 1, completed: 12, cancelled: 0, noShow: 0 },
    progress: {
        theory: { done: 1, required: 1 },
        firstAid: { done: 1, required: 1 },
        practice: { done: '12.00', required: '30.00' },
    },
};

describe('studentSchema', () => {
    it('coerces Decimal-string practice values and strips unrendered fields', () => {
        const student = parseFixture(studentSchema, RAW_STUDENT);

        expect(student.fullName).toBe('Jan Kowalski');
        expect(student.progress.practice.done).toBe(12);
        expect(student.progress.practice.required).toBe(30);
        // Fields the card does not render are stripped.
        expect('payment' in student).toBe(false);
        expect('instructor' in student).toBe(false);
    });
});

describe('fetchSchoolStudents', () => {
    it('fetches and validates the learner list for a school uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            items: [RAW_STUDENT],
            totalCount: 1,
        });

        const result = await fetchSchoolStudents('s-1');

        expect(fetchMock.mock.calls[0][0]).toContain(
            '/api/v1/schools/memberships/s-1/students/',
        );
        expect(result.items).toHaveLength(1);
        expect(result.totalCount).toBe(1);
    });
});

// The detail payload as the dev backend actually answers, trimmed to the blocks
// this screen reads. Two readers on purpose: the second is the one whose amounts
// classification withholds (ABAC-03), which is the case a schema is most likely
// to get wrong because it looks like missing data.
const RAW_DETAIL = {
    ...RAW_STUDENT,
    startedAt: '2026-03-01',
    lastLessonAt: '2026-07-18T09:00:00Z',
    risks: [],
    schoolNotes: '',
    timeline: [],
    recentLessons: [],
    exams: [],
    documents: [
        {
            uuid: 'd-1',
            type: 'MEDICAL_CERTIFICATE',
            typeLabel: 'Orzeczenie lekarskie',
            typeDescription: 'Potwierdzenie braku przeciwwskazań zdrowotnych.',
            status: 'ACCEPTED',
            required: true,
            documentNumber: '',
            note: 'Orzeczenie nadal ważne.',
            verifiedAt: '2026-07-27T00:01:38.212297+02:00',
            verifiedByName: 'Marta Manager',
            attachments: [],
            latestAttachment: null,
        },
    ],
    payment: {
        status: 'SUCCEEDED',
        amount: 4800,
        refundedAmount: 0,
        paidAt: '2026-03-01T12:00:00Z',
        refundedAt: null,
    },
    payments: [],
    practiceBalance: {
        requiredUnits: 40,
        completedUnits: 34,
        scheduledUnits: 6,
        cancelledUnits: 0,
        noShowUnits: 0,
        remainingUnits: 6,
        remainingAfterScheduledUnits: 0,
        lateCancellationLostUnits: 0,
        completionPercent: 85,
        additionalPurchasedUnits: 0,
        additionalUsedUnits: 0,
        additionalScheduledUnits: 0,
        additionalAvailableUnits: 0,
        additionalBalances: [],
    },
};

describe('fetchSchoolStudent', () => {
    it('reads the formalities, the payment and the hour balance', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson(RAW_DETAIL);

        const student = await fetchSchoolStudent('s-1', 'e-1');

        expect(fetchMock.mock.calls[0][0]).toContain(
            '/api/v1/schools/memberships/s-1/students/e-1/',
        );
        expect(student.documents[0].typeLabel).toBe('Orzeczenie lekarskie');
        expect(student.documents[0].required).toBe(true);
        expect(student.payment?.amount).toBe(4800);
        expect(student.practiceBalance?.remainingUnits).toBe(6);
        // The two remainders differ once something is booked, and the screen
        // relies on that difference to separate driving from arranging.
        expect(student.practiceBalance?.remainingAfterScheduledUnits).toBe(0);
    });

    it('keeps the payment status when classification withholds the amounts', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({
            ...RAW_DETAIL,
            payment: {
                status: 'PARTIALLY_REFUNDED',
                amount: null,
                refundedAmount: null,
                paidAt: '2026-07-20T22:01:38.212297Z',
                refundedAt: '2026-07-25T22:01:38.212297Z',
            },
            payments: [],
        });

        const student = await fetchSchoolStudent('s-1', 'e-1');

        // Withheld is not absent: nulls have to survive the schema so the screen
        // can say who may see the amounts instead of printing a blank.
        expect(student.payment?.status).toBe('PARTIALLY_REFUNDED');
        expect(student.payment?.amount).toBeNull();
    });
});
