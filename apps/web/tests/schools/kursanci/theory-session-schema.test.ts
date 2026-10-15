import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    rawTheoryInstructorOptionsResponseSchema,
    rawTheorySessionDetailSchema,
    rawTheorySessionListResponseSchema,
    theorySessionFormSchema,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/teoria/lib/schemas';

// A theory class carries what the schedule needs (day, place, hours),
// and the attendance sheet says who was there.
const buildRawSession = (overrides: Record<string, unknown> = {}) => ({
    uuid: '11111111-1111-1111-1111-111111111111',
    topic: 'Znaki drogowe',
    location: 'Sala 2, ul. Prosta 5',
    starts_at: '2026-08-01T17:00:00+02:00',
    ends_at: '2026-08-01T19:00:00+02:00',
    notes: '',
    instructor: {
        uuid: '22222222-2222-2222-2222-222222222222',
        name: 'Adam Instruktor',
    },
    branch_name: 'Centrum',
    present_count: 3,
    marked_count: 4,
    attendance_open: true,
    ...overrides,
});

describe('theory session schemas', () => {
    it('parses a class list with its turnout', () => {
        const parsed = rawTheorySessionListResponseSchema.parse({
            items: [buildRawSession()],
            total_count: 1,
            scoped_to_own_sessions: false,
        });

        assert.equal(parsed.items[0]?.topic, 'Znaki drogowe');
        assert.equal(parsed.items[0]?.location, 'Sala 2, ul. Prosta 5');
        assert.ok(parsed.items[0]?.startsAt instanceof Date);
        assert.equal(parsed.items[0]?.presentCount, 3);
        assert.equal(parsed.items[0]?.markedCount, 4);
        assert.equal(parsed.scopedToOwnSessions, false);
    });

    it('parses a class without an instructor', () => {
        const parsed = rawTheorySessionListResponseSchema.parse({
            items: [buildRawSession({ instructor: null })],
            total_count: 1,
            scoped_to_own_sessions: false,
        });

        assert.equal(parsed.items[0]?.instructor, null);
    });

    it('parses an empty list narrowed to the instructor own classes (QA-WEB-055)', () => {
        const parsed = rawTheorySessionListResponseSchema.parse({
            items: [],
            total_count: 0,
            scoped_to_own_sessions: true,
        });

        assert.equal(parsed.items.length, 0);
        assert.equal(parsed.scopedToOwnSessions, true);
    });

    it('parses the attendance sheet with its candidates', () => {
        const parsed = rawTheorySessionDetailSchema.parse({
            session: buildRawSession(),
            attendance: [
                {
                    enrollment_uuid: '33333333-3333-3333-3333-333333333333',
                    full_name: 'Lena Kursantka',
                    status: 'PRESENT',
                    note: '',
                },
            ],
            candidates: [
                {
                    enrollment_uuid: '33333333-3333-3333-3333-333333333333',
                    full_name: 'Lena Kursantka',
                    category: 'B',
                },
            ],
            can_manage: true,
        });

        assert.equal(parsed.attendance[0]?.status, 'PRESENT');
        assert.equal(parsed.candidates[0]?.category, 'B');
        assert.equal(parsed.canManage, true);
    });

    it('parses the instructor options offered to the scheduling form', () => {
        const parsed = rawTheoryInstructorOptionsResponseSchema.parse([
            {
                uuid: '22222222-2222-2222-2222-222222222222',
                name: 'Adam Instruktor',
            },
        ]);

        assert.equal(parsed.length, 1);
        assert.equal(parsed[0]?.name, 'Adam Instruktor');
    });
});

describe('theorySessionFormSchema', () => {
    const validInput = {
        schoolSlug: 'warszawa-autowera',
        topic: 'Pierwsza pomoc',
        location: 'Sala 1',
        date: '2026-08-01',
        startTime: '17:00',
        endTime: '19:00',
        notes: '',
    };

    it('accepts a class that ends after it starts', () => {
        assert.equal(
            theorySessionFormSchema.safeParse(validInput).success,
            true,
        );
    });

    it('rejects a class that ends before it starts', () => {
        const result = theorySessionFormSchema.safeParse({
            ...validInput,
            startTime: '19:00',
            endTime: '17:00',
        });

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues.some((issue) => issue.path[0] === 'endTime'),
            true,
        );
    });

    it('requires the place, because the schedule has to name it', () => {
        const result = theorySessionFormSchema.safeParse({
            ...validInput,
            location: '',
        });

        assert.equal(result.success, false);
    });

    it('accepts a class scheduled without naming an instructor', () => {
        assert.equal(
            theorySessionFormSchema.safeParse({
                ...validInput,
                instructorUuid: '',
            }).success,
            true,
        );
    });

    it('accepts a class scheduled with an instructor (QA-WEB-054)', () => {
        assert.equal(
            theorySessionFormSchema.safeParse({
                ...validInput,
                instructorUuid: '22222222-2222-4222-a222-222222222222',
            }).success,
            true,
        );
    });

    it('rejects an instructor value that is not a UUID', () => {
        const result = theorySessionFormSchema.safeParse({
            ...validInput,
            instructorUuid: 'not-a-uuid',
        });

        assert.equal(result.success, false);
    });
});

describe('the branch of a class (QA-30)', () => {
    const input = {
        schoolSlug: 'osk',
        topic: 'Znaki drogowe',
        location: 'Sala 2',
        date: '2026-10-05',
        startTime: '16:00',
        endTime: '18:00',
        notes: '',
        instructorUuid: '',
    };

    it('is optional at the schema level and empty by default', () => {
        assert.equal(
            theorySessionFormSchema.safeParse({ ...input, branchUuid: '' })
                .success,
            true,
        );
        assert.equal(theorySessionFormSchema.safeParse(input).success, true);
    });

    it('accepts a branch uuid and rejects anything else', () => {
        assert.equal(
            theorySessionFormSchema.safeParse({
                ...input,
                branchUuid: '33333333-3333-4333-8333-333333333333',
            }).success,
            true,
        );
        assert.equal(
            theorySessionFormSchema.safeParse({ ...input, branchUuid: 'x' })
                .success,
            false,
        );
    });
});
