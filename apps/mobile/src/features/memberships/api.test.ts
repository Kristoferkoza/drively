import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import {
    fetchMyMemberships,
    fetchSchoolMembershipDetail,
    schoolMembershipDetailSchema,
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
    roleAttributes: {
        isOwner: false,
        isManager: false,
        isOffice: false,
        isInstructor: true,
    },
    roleLabel: 'Instruktor',
    capabilities: { modules: {}, actions: {} },
    modules: [],
};

describe('schoolMembershipSchema', () => {
    it('parses a membership and normalizes its permissions to a full map', () => {
        const membership = parseFixture(schoolMembershipSchema, RAW_MEMBERSHIP);

        expect(membership.uuid).toBe('school-1');
        expect(membership.permissions.canViewStudents).toBe(true);
        // A key the backend omitted defaults to false, not undefined.
        expect(membership.permissions.canManageStudents).toBe(false);
        // ABAC-01 slice 6: server-resolved authorization comes down too.
        expect(membership.roleLabel).toBe('Instruktor');
        expect(membership.roleAttributes.isInstructor).toBe(true);
        expect(membership.capabilities.modules).toBeDefined();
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
                roleAttributes: {
                    isOwner: false,
                    isManager: false,
                    isOffice: false,
                    isInstructor: false,
                },
                roleLabel: 'Dostęp niestandardowy',
                capabilities: { modules: {}, actions: {} },
                modules: [],
            },
        ]);

        const memberships = await fetchMyMemberships();

        expect(memberships).toHaveLength(2);
        expect(memberships[1].permissions.canViewStudents).toBe(false);
        // Round-trips through the array schema too.
        expect(() => schoolMembershipsSchema.parse(memberships)).not.toThrow();
    });
});

// Full profile the backend SchoolMembershipDetailSerializer returns. Blank-able
// fields come as '' and nullable ones as null.
const RAW_DETAIL = {
    uuid: 'school-1',
    schoolName: 'OSK Przykład',
    description: '',
    city: 'Warszawa',
    street: 'ul. Prosta 1',
    postalCode: '00-001',
    phone: '',
    email: '',
    website: null,
    imageUrl: '',
    logoUrl: '',
    openingHours: '',
    rating: 4.75,
    reviewCount: 12,
    passRate: 83,
    categories: ['B', 'A'],
    location: null,
    registryNumber: '',
    registryAuthority: '',
    registryVerifiedAt: null,
    isRegistryVerified: true,
    joinCode: 'ABC123',
    permissions: { canViewStudents: true },
    roleAttributes: {
        isOwner: false,
        isManager: false,
        isOffice: false,
        isInstructor: false,
    },
    roleLabel: 'Dostęp niestandardowy',
    capabilities: { modules: {}, actions: {} },
    modules: [],
};

describe('schoolMembershipDetailSchema', () => {
    it('parses the full profile and normalizes permissions', () => {
        const detail = parseFixture(schoolMembershipDetailSchema, RAW_DETAIL);

        expect(detail.schoolName).toBe('OSK Przykład');
        expect(detail.isRegistryVerified).toBe(true);
        expect(detail.categories).toEqual(['B', 'A']);
        expect(detail.website).toBeNull();
        // Omitted permission key normalizes to false.
        expect(detail.permissions.canManageStudents).toBe(false);
    });

    it('parses a populated location object', () => {
        const detail = parseFixture(schoolMembershipDetailSchema, {
            ...RAW_DETAIL,
            location: {
                latitude: 52.2,
                longitude: 21.0,
                googleMapsUrl: 'https://maps.example/x',
            },
        });

        expect(detail.location?.latitude).toBe(52.2);
    });
});

describe('fetchSchoolMembershipDetail', () => {
    it('fetches the detail for a school uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson(RAW_DETAIL);

        const detail = await fetchSchoolMembershipDetail('school-1');

        expect(fetchMock.mock.calls[0][0]).toContain(
            '/api/v1/schools/memberships/school-1/',
        );
        expect(detail.rating).toBe(4.75);
    });
});
