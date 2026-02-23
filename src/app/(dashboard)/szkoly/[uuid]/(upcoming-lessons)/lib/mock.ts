import type { UpcomingLessonsPreview } from './schemas';

export const exampleUpcomingLessonsPreview: UpcomingLessonsPreview = {
    totalCount: 3,
    items: [
        {
            uuid: '6f3b0f6a-2a4c-4f0f-9f6f-7f7c3c2d1f10',
            studentFirstName: 'Jan',
            studentLastName: 'Kowalski',
            studentFullName: 'Jan Kowalski',
            datetime: new Date('2026-03-02T10:00:00Z'),
            category: 'B',
            schoolUuid: '2d1a7c8e-9f64-4bde-8c3a-3e2a1c9b7d11',
            duration: 90
        },
        {
            uuid: '0a9b8c7d-6e5f-4d3c-2b1a-0f9e8d7c6b55',
            studentFirstName: 'Piotr',
            studentLastName: 'Zieliński',
            studentFullName: 'Piotr Zieliński',
            datetime: new Date('2026-03-03T08:15:00Z'),
            category: 'A',
            schoolUuid: '2d1a7c8e-9f64-4bde-8c3a-3e2a1c9b7d11',
            duration: 60
        },
        {
            uuid: 'c1f2a3b4-5d6e-4f70-8123-9abcdeff0011',
            studentFirstName: 'Anna',
            studentLastName: 'Nowak',
            studentFullName: 'Anna Nowak',
            datetime: new Date('2026-03-03T14:30:00Z'),
            category: 'C1+E',
            schoolUuid: '2d1a7c8e-9f64-4bde-8c3a-3e2a1c9b7d11',
            duration: 90
        },
    ],
};
