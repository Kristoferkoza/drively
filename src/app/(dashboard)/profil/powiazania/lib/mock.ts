import type { UserConnections } from './schemas';

export const exampleUserConnections: UserConnections = {
    studentCourses: [
        {
            uuid: '1',
            category: 'A',
            courseLabel: 'Standardowy',
            status: 'ACTIVE',
            school: {
                name: 'Auto-Szkoła Premium Driving Academy',
                city: 'Warszawa',
            },
            instructor: { name: 'Adam Nowak', phone: '+48 987 654 321' },
            startedAt: new Date('2024-12-01T00:00:00.000Z'),
            lastLessonAt: new Date('2025-02-08T08:00:00.000Z'),
            nextLessonAt: new Date('2025-02-14T08:00:00.000Z'),
            progress: {
                theory: { done: 24, required: 30 },
                firstAid: { done: 6, required: 6 },
                practice: { done: 12, required: 30 },
            },
        },
        {
            uuid: '2',
            category: 'B',
            courseLabel: 'Przyspieszony',
            status: 'INACTIVE',
            school: { name: 'Moto Szkoła Kraków', city: 'Kraków' },
            instructor: { name: 'Katarzyna Wiśniewska' },
            startedAt: new Date('2024-06-15T00:00:00.000Z'),
            lastLessonAt: new Date('2024-09-20T08:00:00.000Z'),
            nextLessonAt: null,
            progress: {
                theory: { done: 30, required: 30 },
                firstAid: { done: 6, required: 6 },
                practice: { done: 30, required: 30 },
            },
        },
    ],

    instructorAffiliations: [
        // {
        //     uuid: 's1',
        //     name: 'Auto-Szkoła Premium Driving Academy',
        //     city: 'Warszawa',
        //     categories: ['B', 'C', 'C+E'],
        //     activeStudents: 14,
        //     nextLessonAt: new Date('2025-02-13T08:00:00.000Z'),
        //     permissions: [
        //         'Prowadzenie zajęć',
        //         'Dostęp do grafiku',
        //         'Wgląd w finanse',
        //         'Zarządzanie kursantami',
        //         'Edycja profilu szkoły',
        //     ],
        // },
        // {
        //     uuid: 's2',
        //     name: 'Moto Szkoła Kraków',
        //     city: 'Kraków',
        //     categories: ['A', 'A2'],
        //     activeStudents: 6,
        //     nextLessonAt: null,
        //     permissions: ['Prowadzenie zajęć', 'Dostęp do grafiku'],
        // },
    ],
};
