import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import { fetchSchoolStudents, studentSchema } from './api';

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
