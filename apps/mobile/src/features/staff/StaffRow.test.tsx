import { staffMemberSchema } from '@/features/staff/api';
import { renderWithProviders, screen } from '@/test';

import { StaffRow } from './StaffRow';

const noop = () => {};

const member = (overrides: Record<string, unknown>) =>
    staffMemberSchema.parse({
        uuid: 'u-1',
        firstName: 'Anna',
        lastName: 'Nowak',
        email: 'anna@example.com',
        dataScope: 'own',
        preferredLessonDurationMinutes: 90,
        isActive: true,
        joinDate: '2026-01-05',
        permissions: {},
        schoolUuid: 's-1',
        ...overrides,
    });

describe('StaffRow', () => {
    it('shows the full name and the data scope', () => {
        renderWithProviders(<StaffRow member={member({})} onPress={noop} />);

        expect(screen.getByText('Anna Nowak')).toBeTruthy();
        expect(screen.getByText('Tylko własne')).toBeTruthy();
    });

    it('leaves an active member unmarked, because nearly all of them are', () => {
        // A badge on every row marks the rule and says nothing (DESIGN.md §5).
        renderWithProviders(<StaffRow member={member({})} onPress={noop} />);

        expect(screen.queryByText('Aktywny')).toBeNull();
    });

    it('falls back to the email when the name is blank', () => {
        renderWithProviders(
            <StaffRow
                member={member({ firstName: '', lastName: '' })}
                onPress={noop}
            />,
        );

        expect(screen.getByText('anna@example.com')).toBeTruthy();
    });

    it('marks an inactive member', () => {
        renderWithProviders(
            <StaffRow member={member({ isActive: false })} onPress={noop} />,
        );

        expect(screen.getByText('Nieaktywny')).toBeTruthy();
    });
});
