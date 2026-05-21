import type { SchoolCourse } from './schemas';

export const exampleSchoolCourse: SchoolCourse = {
    uuid: '3d5b2f5e-0f6f-4c2a-9b8a-2c0b2a5e6d1a',
    name: 'Kurs prawa jazdy kat. B',
    category: 'B',
    theoryHours: 30,
    practiceHours: 30,
    price: 3200,
    schoolUuid: 'b6b5f4e8-7c2a-4f8d-8b9f-3b9c2d1a5d11',
    requirements: {
        status: 'CAN_START',
        minAgeYears: 17,
        eligibleFrom: new Date('2026-02-01'),
        licenseAgeDate: new Date('2026-05-01'),
        canStartCourse: true,
        canObtainLicense: true,
        requiresGuardianConsent: false,
        requiresMedicalCertificate: true,
        requiresPsychologicalCertificate: false,
        requiresExistingLicenseCategory: null,
        requiredDocuments: [
            'Profil kandydata na kierowcę (PKK)',
            'Orzeczenie lekarskie',
        ],
        legalNotes: [
            'Kurs można rozpocząć najwcześniej 3 miesiące przed osiągnięciem wymaganego wieku.',
        ],
    },

    courseExtras: [
        {
            uuid: 'f1b2c3d4-1111-4a22-9c33-1234567890ab',
            name: 'Egzamin wewnętrzny (dodatkowy termin)',
            description:
                'Dodatkowy termin egzaminu wewnętrznego teoretycznego i praktycznego.',
            price: 150,
        },
        {
            uuid: 'a9e8d7c6-2222-4b33-8c44-abcdef123456',
            name: 'Jazdy doszkalające (1h)',
            description:
                'Dodatkowa godzina jazd doszkalających z instruktorem.',
            price: 140,
        },
    ],

    instructors: [
        {
            uuid: 'b7c6d5e4-3333-4c44-8d55-0a1b2c3d4e5f',
            name: 'Jan Kowalski',
            avatarUrl: 'https://example.com/avatars/jan-kowalski.jpg',
            rating: 4.7,
            categories: ['B', 'A', 'B+E'],
        },
        {
            uuid: 'c1d2e3f4-4444-4d55-9e66-1f2e3d4c5b6a',
            name: 'Anna Nowak',
            avatarUrl: null,
            rating: 4.9,
            categories: ['B'],
        },
    ],
};
