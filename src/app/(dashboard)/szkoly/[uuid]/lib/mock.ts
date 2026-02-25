import type { SchoolDetails } from './schemas';

export const schoolMembership1: SchoolDetails = {
    uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
    schoolName: 'OSK AutoStart',
    city: 'Kraków',
    street: 'ul. Karmelicka 12',
    postalCode: '31-128',
    phone: '+48 12 345 67 89',
    email: 'kontakt@osk-autostart.pl',
    permissions: {
        canTeachLessons: true,
        canViewStudents: true,
        canViewStaff: false,
        canApproveStaff: false,
        canViewFinances: false,
        canEditSchoolSettings: false,
    },
};

export const schoolMembership2: SchoolDetails = {
    uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
    schoolName: 'Ośrodek Szkolenia Kierowców V-Max',
    city: 'Warszawa',
    street: 'ul. Marszałkowska 87',
    postalCode: '00-683',
    phone: '+48 22 456 78 90',
    email: 'biuro@osk-vmax.pl',
    permissions: {
        canTeachLessons: true,
        canViewStudents: true,
        canViewStaff: true,
        canApproveStaff: true,
        canViewFinances: true,
        canEditSchoolSettings: true,
    },
};

export const schoolDetailsMock: SchoolDetails[] = [
    schoolMembership1,
    schoolMembership2,
];

export const getSchoolByUuid = (
    uuid: string,
    items: SchoolDetails[] = schoolDetailsMock,
): SchoolDetails | undefined => items.find((s) => s.uuid === uuid);
