import type { SchoolPermission, UserConnections } from './schemas';

export const courseStatusMeta = {
    ACTIVE: {
        label: 'W trakcie',
        badgeClassName: 'bg-green-600/10 text-green-600',
    },
    PAUSED: {
        label: 'Wstrzymany',
        badgeClassName: 'bg-yellow-500/15 text-yellow-500',
    },
    COMPLETED: {
        label: 'Zakończony',
        badgeClassName: 'bg-gray-900/10 text-gray-900',
    },
    CANCELLED: {
        label: 'Anulowany',
        badgeClassName: 'bg-red-600/10 text-red-600',
    },
} as const;

export const permissionLabels: Record<SchoolPermission, string> = {
    TEACH: 'Prowadzenie zajęć',
    SCHEDULE: 'Grafik',
    MANAGE_STUDENTS: 'Kursanci',
    VIEW_FINANCES: 'Finanse',
    ADMIN: 'Administracja',
};

export const exampleUserConnections: UserConnections = {
    studentCourses: [
        {
            uuid: 'd0b6a20a-17d8-4c91-8e18-8b3f4d28c98b',
            category: 'B',
            status: 'ACTIVE',
            startedAt: new Date('2024-12-01T10:00:00.000Z'),
            school: {
                uuid: '7c39b6a7-2b51-4e4e-9e2d-1cf4dd3d0b11',
                name: 'Auto-Szkoła Premium',
                address: 'ul. Przykładowa 15',
                city: 'Warszawa',
                phone: '+48 987 654 321',
            },
            leadInstructor: {
                uuid: '2bbdb2d8-3eab-41bf-9f29-2f99b0eaa420',
                fullName: 'Adam Nowak',
                phone: '+48 987 654 321',
            },
            theoryHoursCompleted: 18,
            firstAidHoursCompleted: 2,
            practiceHoursCompleted: 12,
            lastLessonAt: new Date('2026-02-10T17:00:00.000Z'),
            nextLessonAt: new Date('2026-02-14T09:30:00.000Z'),
        },
        {
            uuid: '2b1a6d0a-0b54-4b89-bc5b-9a33a3beedc1',
            category: 'A',
            status: 'PAUSED',
            startedAt: new Date('2025-06-10T10:00:00.000Z'),
            school: {
                uuid: 'bb7f7f62-6c8d-4c38-8e8e-4a9b1b06a3ef',
                name: 'MotoStart',
                address: 'ul. Motocyklowa 7',
                city: 'Warszawa',
            },
            leadInstructor: null,
            theoryHoursCompleted: 10,
            firstAidHoursCompleted: 0,
            practiceHoursCompleted: 6,
            lastLessonAt: null,
            nextLessonAt: null,
        },
    ],

    instructorAffiliations: [
        {
            uuid: 'c2b4cbd0-4d8c-4b6e-8b6b-6dd6a4d7c1e1',
            school: {
                uuid: '7c39b6a7-2b51-4e4e-9e2d-1cf4dd3d0b11',
                name: 'Auto-Szkoła Premium',
                address: 'ul. Przykładowa 15',
                city: 'Warszawa',
            },
            categories: ['B', 'C'],
            permissions: ['TEACH', 'SCHEDULE', 'MANAGE_STUDENTS'],
            activeStudentsCount: 12,
            nextLessonAt: new Date('2026-02-12T14:00:00.000Z'),
        },
    ],
};
