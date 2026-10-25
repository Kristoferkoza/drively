import { mockFetchJson } from '@/test';

import {
    buildOutstandingDocumentationPath,
    fetchOutstandingDocumentation,
    outstandingDocumentationSchema,
} from './api';

// This endpoint is the odd one out: snake_case keys and a `{count, results}`
// envelope. The fixture is a real response, so the day somebody normalises the
// backend these tests fail instead of the screen going blank.
const LIVE_ENTRY = {
    lesson_uuid: 'f3e6e18e-5880-43aa-8b64-6edfa45bda9e',
    enrollment_uuid: '37bd8ab3-c96b-4703-b585-38c47eb833c4',
    student_name: 'Piotr Mazur',
    instructor_name: 'Tomasz Baran',
    lesson_date: '2026-05-04',
    ended_at: '2026-05-04T09:30:00+02:00',
    status: 'COMPLETED',
    due_level: 'MANAGER_ESCALATION',
};

describe('outstandingDocumentationSchema', () => {
    it('accepts the response the backend really sends', () => {
        expect(
            outstandingDocumentationSchema.safeParse(LIVE_ENTRY).success,
        ).toBe(true);
    });

    it('accepts a card that waits for the learner signature', () => {
        expect(
            outstandingDocumentationSchema.parse({
                ...LIVE_ENTRY,
                due_level: 'STUDENT_SIGNATURE',
            }).due_level,
        ).toBe('STUDENT_SIGNATURE');
    });

    it('treats a missing due level as "not late yet", not as a broken row', () => {
        const { due_level: _dropped, ...notLateYet } = LIVE_ENTRY;

        const parsed = outstandingDocumentationSchema.parse(notLateYet);

        expect(parsed.due_level).toBeNull();
    });

    it('refuses a level nobody defined, because the badge maps it by name', () => {
        expect(
            outstandingDocumentationSchema.safeParse({
                ...LIVE_ENTRY,
                due_level: 'SOMETHING_ELSE',
            }).success,
        ).toBe(false);
    });
});

describe('buildOutstandingDocumentationPath', () => {
    it('asks the whole queue when no level is chosen', () => {
        const path = buildOutstandingDocumentationPath('s-1');

        expect(path).toContain(
            '/api/v1/schools/memberships/s-1/lessons/documentation/outstanding/',
        );
        expect(path).toContain('limit=100');
        expect(path).not.toContain('due_level');
    });

    it('passes the level in the snake_case name the backend reads', () => {
        expect(
            buildOutstandingDocumentationPath('s-1', 'INSTRUCTOR_OVERDUE'),
        ).toContain('dueLevel=INSTRUCTOR_OVERDUE');
    });

    it('passes the overdue total as the OVERDUE filter', () => {
        expect(buildOutstandingDocumentationPath('s-1', 'OVERDUE')).toContain(
            'dueLevel=OVERDUE',
        );
    });
});

describe('fetchOutstandingDocumentation', () => {
    it('keeps the count, so a cut list can say how much it hid', async () => {
        mockFetchJson({ count: 346, results: [LIVE_ENTRY] });

        const response = await fetchOutstandingDocumentation('s-1');

        expect(response.count).toBe(346);
        expect(response.results).toHaveLength(1);
    });
});
