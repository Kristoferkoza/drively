import type { UserConnections } from './schemas';

export const exampleUserConnections: UserConnections = {
    studentCourses: [
        {
            uuid: '1',
            category: 'B',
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
            category: 'A',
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
        {
            uuid: '3',
            category: 'C',
            courseLabel: 'Standardowy',
            status: 'SUSPENDED',
            school: { name: 'Szkoła Jazdy Turbo', city: 'Gdańsk' },
            instructor: { name: 'Marek Zieliński', phone: '+48 600 111 222' },
            startedAt: new Date('2025-01-10T00:00:00.000Z'),
            lastLessonAt: new Date('2025-01-28T08:00:00.000Z'),
            nextLessonAt: null,
            progress: {
                theory: { done: 10, required: 20 },
                firstAid: { done: 0, required: 6 },
                practice: { done: 2, required: 20 },
            },
        },
    ],

    instructorAffiliations: [
        {
            uuid: 's1',
            name: 'Auto-Szkoła Premium Driving Academy',
            city: 'Warszawa',
            categories: ['B', 'C', 'C+E'],
            activeStudents: 14,
            nextLessonAt: new Date('2025-02-13T08:00:00.000Z'),
            permissions: [
                'Prowadzenie zajęć',
                'Dostęp do grafiku',
                'Wgląd w finanse',
                'Zarządzanie kursantami',
                'Edycja profilu szkoły',
            ],
        },
        {
            uuid: 's2',
            name: 'Moto Szkoła Kraków',
            city: 'Kraków',
            categories: ['A', 'A2'],
            activeStudents: 6,
            nextLessonAt: null,
            permissions: ['Prowadzenie zajęć', 'Dostęp do grafiku'],
        },
    ],
};
