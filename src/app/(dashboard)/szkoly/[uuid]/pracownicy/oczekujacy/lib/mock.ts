import type { PendingStaffMember } from './schemas';

export const examplePendingStaff: PendingStaffMember[] = [
    {
        uuid: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        firstName: 'Jan',
        lastName: 'Kowalski',
        requestDate: new Date('2026-03-19'),
        fullName: 'Jan Kowalski',
        email: 'jan.kowalski@przyklad.pl',
        phoneNumber: '+48 501 234 567',
    },
    {
        uuid: '9c858901-8a57-4791-81fe-4c455b099bc9',
        firstName: 'Anna',
        lastName: 'Nowak',
        requestDate: new Date('2026-03-18'),
        fullName: 'Anna Nowak',
        email: 'anna.nowak@przyklad.pl',
        phoneNumber: '+48 512 345 678',
    },
];
