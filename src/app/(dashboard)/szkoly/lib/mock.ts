import { schoolMembershipsSchema } from './schemas';

export const mockSchoolMemberships = schoolMembershipsSchema.parse([
    {
        uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
        schoolName: 'Drively Kraków',
        city: 'Kraków',
        permissions: {
            canTeachLessons: true,
            canViewStudents: true,
            canViewStaff: false,
            canApproveStaff: false,
            canViewFinances: false,
            canEditSchoolSettings: false,
        },
    },
    {
        uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
        schoolName: 'Drively Warszawa',
        city: 'Warszawa',
        permissions: {
            canTeachLessons: true,
            canViewStudents: true,
            canViewStaff: true,
            canApproveStaff: true,
            canViewFinances: true,
            canEditSchoolSettings: true,
        },
    },
]);
