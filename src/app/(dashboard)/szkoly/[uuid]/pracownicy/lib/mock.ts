import type { Staff } from './schemas';

export const exampleStaff: Staff = {
    items: [
        {
            uuid: '550e8400-e29b-41d4-a716-446655440000',
            firstName: 'Jan',
            lastName: 'Kowalski',
            fullName: 'Jan Kowalski',
            permissions: {
                canTeachLessons: true,
                canViewStudents: true,
                canViewStaff: true,
                canManageStaff: true,
                canViewFinances: true,
                canEditSchoolSettings: true,
            },
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440001',
            firstName: 'Anna',
            lastName: 'Nowak',
            fullName: 'Anna Nowak',
            permissions: {
                canTeachLessons: true,
                canViewStudents: true,
                canViewStaff: true,
                canManageStaff: false,
                canViewFinances: false,
                canEditSchoolSettings: false,
            },
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440002',
            firstName: 'Piotr',
            lastName: 'Wiśniewski',
            fullName: 'Piotr Wiśniewski',
            permissions: {
                canTeachLessons: false,
                canViewStudents: true,
                canViewStaff: false,
                canManageStaff: false,
                canViewFinances: false,
                canEditSchoolSettings: false,
            },
            schoolUuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
        },
    ],
    totalCount: 3,
};
