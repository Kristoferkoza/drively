import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import { fetchSchoolStaff, staffMemberSchema } from './api';

const RAW_MEMBER = {
    uuid: 'u-1',
    firstName: 'Anna',
    lastName: 'Nowak',
    email: 'anna@example.com',
    dataScope: 'own',
    preferredLessonDurationMinutes: 90,
    membershipStatus: 'active',
    joinDate: '2026-01-05',
    permissions: { canTeachLessons: true },
    schoolUuid: 's-1',
};

describe('staffMemberSchema', () => {
    it('parses a member and normalizes partial permissions to a full map', () => {
        const member = parseFixture(staffMemberSchema, RAW_MEMBER);

        expect(member.email).toBe('anna@example.com');
        expect(member.membershipStatus).toBe('active');
        expect(member.permissions.canTeachLessons).toBe(true);
        // Omitted permission key defaults to false.
        expect(member.permissions.canManageStaff).toBe(false);
    });

    it('accepts blank names (a member may have only an email)', () => {
        const member = parseFixture(staffMemberSchema, {
            ...RAW_MEMBER,
            firstName: '',
            lastName: '',
        });

        expect(member.firstName).toBe('');
    });
});

describe('fetchSchoolStaff', () => {
    it('fetches and validates the staff list for a school uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            items: [
                RAW_MEMBER,
                { ...RAW_MEMBER, uuid: 'u-2', permissions: {} },
            ],
            totalCount: 2,
            pendingRequestsCount: 1,
        });

        const result = await fetchSchoolStaff('s-1');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/schools/memberships/s-1/staff/',
        );
        expect(result.items).toHaveLength(2);
        expect(result.pendingRequestsCount).toBe(1);
        expect(result.items[1]?.permissions.canTeachLessons).toBe(false);
    });
});
