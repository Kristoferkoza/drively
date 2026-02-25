import type { SchoolMembership } from '../../lib/schemas';

export const schoolMembership1: SchoolMembership = {
    uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
    schoolName: 'OSK AutoStart',
    city: 'Kraków',
    permissions: {
        canTeachLessons: true,
        canViewStudents: true,
        canViewStaff: false,
        canApproveStaff: false,
        canViewFinances: false,
        canEditSchoolSettings: false,
    },
};

export const schoolMembership2: SchoolMembership = {
    uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
    schoolName: 'Ośrodek Szkolenia Kierowców V-Max',
    city: 'Warszawa',
    permissions: {
        canTeachLessons: true,
        canViewStudents: true,
        canViewStaff: true,
        canApproveStaff: true,
        canViewFinances: true,
        canEditSchoolSettings: true,
    },
};

export const schoolMembershipsMock: SchoolMembership[] = [
    schoolMembership1,
    schoolMembership2,
];

export const getSchoolByUuid = (
    uuid: string,
    items: SchoolMembership[] = schoolMembershipsMock,
): SchoolMembership | undefined => items.find((s) => s.uuid === uuid);
