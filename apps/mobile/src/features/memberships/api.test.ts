import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import {
    fetchMyMemberships,
    schoolMembershipSchema,
    schoolMembershipsSchema,
} from './api';

// Shape the backend SchoolMembershipSerializer returns (permissions is a
// partial map — only the enabled keys come down).
const RAW_MEMBERSHIP = {
    uuid: 'school-1',
    schoolName: 'OSK Przykład',
    city: 'Warszawa',
    permissions: { canViewStudents: true, canTeachLessons: true },
};

describe('schoolMembershipSchema', () => {
    it('parses a membership and normalizes its permissions to a full map', () => {
        const membership = parseFixture(schoolMembershipSchema, RAW_MEMBERSHIP);

        expect(membership.uuid).toBe('school-1');
        expect(membership.permissions.canViewStudents).toBe(true);
        // A key the backend omitted defaults to false, not undefined.
        expect(membership.permissions.canManageStudents).toBe(false);
    });
});

describe('fetchMyMemberships', () => {
    it('fetches and validates the active memberships list', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson([
            RAW_MEMBERSHIP,
            {
                uuid: 'school-2',
                schoolName: 'Auto-Szkoła Kraków',
                city: 'Kraków',
                permissions: {},
            },
        ]);

        const memberships = await fetchMyMemberships();

        expect(memberships).toHaveLength(2);
        expect(memberships[1].permissions.canViewStudents).toBe(false);
        // Round-trips through the array schema too.
        expect(() => schoolMembershipsSchema.parse(memberships)).not.toThrow();
    });
});
