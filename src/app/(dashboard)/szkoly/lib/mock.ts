import { INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS } from '@/lib/work-permissions';

import type { SchoolMemberships } from './schemas';

export const mockSchoolMemberships: SchoolMemberships = [
    {
        uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
        schoolName: 'OSK AutoStart',
        city: 'Kraków',
        permissions: { ...INSTRUCTOR_WORK_PERMISSIONS },
    },
    {
        uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
        schoolName: 'Ośrodek Szkolenia Kierowców V-Max',
        city: 'Warszawa',
        permissions: { ...MANAGER_WORK_PERMISSIONS },
    },
];
