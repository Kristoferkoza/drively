import { fetchPermissionCatalog, saveStaffAccess } from '@/features/staff/api';
import type { StaffDetail } from '@/features/staff/api';
import { ApiError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import { StaffAccessPanel } from './StaffAccessPanel';

jest.mock('@/features/staff/api', () => ({
    fetchPermissionCatalog: jest.fn(),
    saveStaffAccess: jest.fn(),
}));

const mockedCatalog = fetchPermissionCatalog as jest.MockedFunction<
    typeof fetchPermissionCatalog
>;
const mockedSave = saveStaffAccess as jest.MockedFunction<
    typeof saveStaffAccess
>;

const CATALOG = {
    groups: [
        {
            key: 'lessons',
            label: 'Jazdy',
            pairs: [
                {
                    key: 'lessons',
                    label: 'Zajęcia',
                    viewKey: 'canViewLessons',
                    manageKey: 'canManageLessons',
                },
            ],
            flags: [],
        },
    ],
    implications: [],
    branches: [
        { uuid: 'branch-1', name: 'Mokotów' },
        { uuid: 'branch-2', name: 'Praga' },
    ],
};

const member = (overrides: Partial<StaffDetail> = {}) =>
    ({
        uuid: 'u-1',
        firstName: 'Anna',
        lastName: 'Nowak',
        email: 'anna@example.com',
        dataScope: 'own',
        preferredLessonDurationMinutes: 90,
        membershipStatus: 'active',
        joinDate: '2026-01-05',
        permissions: {},
        schoolUuid: 's-1',
        phoneNumber: '',
        categories: [],
        medicalExamValidUntil: null,
        psychologicalExamValidUntil: null,
        instructorLicenceValidUntil: null,
        branchUuids: [],
        updatedAt: '2026-10-20T09:15:00.123456+02:00',
        ...overrides,
    }) as StaffDetail;

const render = (overrides: Partial<StaffDetail> = {}) =>
    renderWithProviders(
        <StaffAccessPanel
            member={member(overrides)}
            canManage
            isSelf={false}
        />,
    );

describe('StaffAccessPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedCatalog.mockResolvedValue(CATALOG);
        mockedSave.mockResolvedValue(undefined);
    });

    it('offers the branches to pick once the scope is narrowed to them', async () => {
        // The scope was settable without them, so a save landed "these
        // branches" with an empty list, which reaches nothing at all.
        render();
        fireEvent.press(await screen.findByText('Wybrane oddziały'));

        expect(await screen.findByText('Mokotów')).toBeTruthy();
        expect(screen.getByText('Praga')).toBeTruthy();
    });

    it('sends the branches ticked here, not the ones already stored', async () => {
        render();
        fireEvent.press(await screen.findByText('Wybrane oddziały'));
        fireEvent.press(await screen.findByText('Praga'));
        fireEvent.press(screen.getByText('Zapisz dostęp'));

        await waitFor(() => {
            expect(mockedSave).toHaveBeenCalledWith(
                's-1',
                'u-1',
                expect.objectContaining({
                    dataScope: 'branches',
                    branchUuids: ['branch-2'],
                }),
            );
        });
    });

    it("sends the read it was based on, so a colleague's newer edit is not undone", async () => {
        render();
        // The button stays disabled until the catalog has answered.
        await screen.findByText('Zajęcia');
        fireEvent.press(screen.getByText('Zapisz dostęp'));

        await waitFor(() => {
            expect(mockedSave).toHaveBeenCalledWith(
                's-1',
                'u-1',
                expect.objectContaining({
                    expectedUpdatedAt: '2026-10-20T09:15:00.123456+02:00',
                }),
            );
        });
    });

    it('shows the backend refusal when the access changed in the meantime', async () => {
        mockedSave.mockRejectedValue(
            new ApiError(409, 'Conflict', {
                detail: 'Ten wpis zmienił się, zanim zapisałeś swoje zmiany.',
            }),
        );
        render();
        // The button stays disabled until the catalog has answered.
        await screen.findByText('Zajęcia');
        fireEvent.press(screen.getByText('Zapisz dostęp'));

        expect(
            await screen.findByText(
                'Ten wpis zmienił się, zanim zapisałeś swoje zmiany.',
            ),
        ).toBeTruthy();
    });

    it('warns that a branch scope with nothing ticked reaches no data', async () => {
        render();
        fireEvent.press(await screen.findByText('Wybrane oddziały'));

        expect(
            await screen.findByText(
                'Bez wybranego oddziału ta osoba nie zobaczy żadnych danych.',
            ),
        ).toBeTruthy();
    });
});
