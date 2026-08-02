import { mockFetchJson } from '@/test';

import {
    fetchSchoolStudentsWaitingInstructor,
    waitingStudentSchema,
} from './api';

/**
 * L26-MOB-C01 slice 2/3: the queue of learners nobody drives with yet.
 *
 * The shape below is the one the backend really answers, taken from a live
 * response of `SchoolStudentWaitingInstructorItemSerializer` rather than from
 * reading the serializer and hoping.
 */
const LIVE_ITEM = {
    uuid: 'cc05ee05-e68c-42fd-b664-200632d7e3ab',
    fullName: 'Klaudia Sowa',
    category: 'B',
    courseLabel: 'Kurs B Autowera',
    status: 'ACTIVE',
    nextLessonAt: null,
    progress: {
        theory: { done: 30, required: 30 },
        firstAid: { done: 6, required: 6 },
        // DRF serializes DecimalField as a string, which is why the schema
        // coerces rather than expecting a number.
        practice: { done: '30.00', required: '30.00' },
    },
    waitingSince: '2026-05-11',
    waitingDays: 83,
    waitingForLabel: 'Oczekuje na przypisanie dowolnego instruktora',
    actionHint: 'Przypisz dostępnego instruktora i zaplanuj pierwszą jazdę.',
    // The desk fields the phone deliberately does not render.
    waitEstimate: { days: 12, label: 'około dwóch tygodni' },
    formalities: { acceptedCount: 2, missingCount: 1 },
    activeProposal: null,
};

describe('waitingStudentSchema', () => {
    it('accepts the response the backend really sends', () => {
        const result = waitingStudentSchema.safeParse(LIVE_ITEM);

        expect(result.success).toBe(true);
    });

    it('coerces the practice hours DRF sends as strings', () => {
        const parsed = waitingStudentSchema.parse(LIVE_ITEM);

        expect(parsed.progress.practice.done).toBe(30);
    });

    it('drops the desk fields instead of carrying them to the screen', () => {
        const parsed = waitingStudentSchema.parse(LIVE_ITEM);

        expect(parsed).not.toHaveProperty('waitEstimate');
        expect(parsed).not.toHaveProperty('formalities');
    });

    it('refuses an item with no waiting time, which is the whole card', () => {
        const { waitingDays: _dropped, ...withoutDays } = LIVE_ITEM;

        expect(waitingStudentSchema.safeParse(withoutDays).success).toBe(false);
    });
});

describe('fetchSchoolStudentsWaitingInstructor', () => {
    it('asks the queue endpoint with the page limit', async () => {
        mockFetchJson({ items: [LIVE_ITEM], totalCount: 3 });

        await fetchSchoolStudentsWaitingInstructor('s-1');

        const [url] = (globalThis.fetch as jest.Mock).mock.calls[0];
        expect(String(url)).toContain(
            '/api/v1/schools/memberships/s-1/students/waiting-instructor/',
        );
        expect(String(url)).toContain('limit=100');
    });

    it('keeps the total, so a truncated queue can say how much it cut', async () => {
        mockFetchJson({ items: [LIVE_ITEM], totalCount: 3 });

        const response = await fetchSchoolStudentsWaitingInstructor('s-1');

        expect(response.totalCount).toBe(3);
        expect(response.items).toHaveLength(1);
    });
});
