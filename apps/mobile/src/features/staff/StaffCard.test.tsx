import { staffMemberSchema } from '@/features/staff/api';
import { renderWithProviders, screen } from '@/test';

import { StaffCard } from './StaffCard';

const member = (overrides: Record<string, unknown>) =>
    staffMemberSchema.parse({
        uuid: 'u-1',
        firstName: 'Anna',
        lastName: 'Nowak',
        email: 'anna@example.com',
        position: 'Instruktor',
        preferredLessonDurationMinutes: 90,
        status: 'ACTIVE',
        joinDate: '2026-01-05',
        permissions: {},
        schoolUuid: 's-1',
        ...overrides,
    });

describe('StaffCard', () => {
    it('shows the full name, position and an active badge', () => {
        renderWithProviders(<StaffCard member={member({})} />);

        expect(screen.getByText('Anna Nowak')).toBeTruthy();
        expect(screen.getByText('Instruktor')).toBeTruthy();
        expect(screen.getByText('Aktywny')).toBeTruthy();
    });

    it('falls back to the email when the name is blank', () => {
        renderWithProviders(
            <StaffCard member={member({ firstName: '', lastName: '' })} />,
        );

        expect(screen.getByText('anna@example.com')).toBeTruthy();
    });

    it('marks an inactive member', () => {
        renderWithProviders(
            <StaffCard member={member({ status: 'INACTIVE' })} />,
        );

        expect(screen.getByText('Nieaktywny')).toBeTruthy();
    });
});
