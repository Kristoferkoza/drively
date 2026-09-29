import { type ReactNode } from 'react';

import { fetchDocumentationBacklog } from '@/features/documentation/backlog';
import { fetchSchoolLessons } from '@/features/lessons/listApi';
import { renderWithProviders, screen } from '@/test';

import SchoolLessonListScreen from '../../app/(app)/szkola/jazdy';

jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

// The gate has its own suite; this one is about what the screen renders once
// the gate has said yes.
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1', schoolName: 'OSK Test' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
}));

jest.mock('@/features/lessons/listApi', () => ({
    fetchSchoolLessons: jest.fn(),
}));

jest.mock('@/features/documentation/backlog', () => ({
    ...jest.requireActual<object>('@/features/documentation/backlog'),
    fetchDocumentationBacklog: jest.fn(),
}));

describe('SchoolLessonListScreen documentation entry', () => {
    it('shows how much documentation waits and how much of it is late, for this school', async () => {
        (fetchSchoolLessons as jest.Mock).mockResolvedValue({
            items: [],
            totalCount: 0,
        });
        (fetchDocumentationBacklog as jest.Mock).mockResolvedValue([
            {
                schoolUuid: 'school-2',
                outstandingDocumentation: 9,
                overdueDocumentation: 9,
            },
            {
                schoolUuid: 'school-1',
                outstandingDocumentation: 3,
                overdueDocumentation: 1,
            },
        ]);

        renderWithProviders(<SchoolLessonListScreen />);

        expect(
            await screen.findByText('3 wpisy czekają na podpis, 1 po terminie'),
        ).toBeTruthy();
    });
});
