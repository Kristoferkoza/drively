import type { Staff } from './schemas';

export const exampleStaff: Staff = {
    items: [
        {
            uuid: '550e8400-e29b-41d4-a716-446655440000',
            firstName: 'Jan',
            lastName: 'Kowalski',
            fullName: 'Jan Kowalski',
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440001',
            firstName: 'Anna',
            lastName: 'Nowak',
            fullName: 'Anna Nowak',
        },
        {
            uuid: '550e8400-e29b-41d4-a716-446655440002',
            firstName: 'Piotr',
            lastName: 'Wiśniewski',
            fullName: 'Piotr Wiśniewski',
        },
    ],
    totalCount: 3,
};
