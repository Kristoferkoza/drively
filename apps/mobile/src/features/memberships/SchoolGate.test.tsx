import { Text } from '@/components/ui';
import { renderWithProviders, screen } from '@/test';

import { useActiveSchool } from './ActiveSchoolProvider';
import { SchoolGate, useSchoolAccess } from './SchoolGate';

jest.mock('./ActiveSchoolProvider', () => ({ useActiveSchool: jest.fn() }));

const mockedUseActiveSchool = useActiveSchool as jest.MockedFunction<
    typeof useActiveSchool
>;

const membership = (canViewVehicles: boolean) =>
    ({
        uuid: 'school-1',
        capabilities: {
            modules: { vehicles: { view: canViewVehicles, manage: false } },
            actions: {},
        },
    }) as unknown as ReturnType<typeof useActiveSchool>['activeSchool'];

const givenSchool = (
    status: 'loading' | 'error' | 'no-school' | 'ready',
    canViewVehicles = true,
) => {
    mockedUseActiveSchool.mockReturnValue({
        status,
        activeSchool: status === 'ready' ? membership(canViewVehicles) : null,
        refetch: jest.fn(),
    } as unknown as ReturnType<typeof useActiveSchool>);
};

function Probe() {
    const access = useSchoolAccess('vehicles:view');

    return (
        <>
            <Text>{`uuid:${access.schoolUuid ?? 'brak'}`}</Text>
            <SchoolGate access={access} deniedDescription="Nie ta sekcja.">
                <Text>Zawartość ekranu</Text>
            </SchoolGate>
        </>
    );
}

describe('useSchoolAccess', () => {
    it('hands out the school uuid only when the capability is there', () => {
        // Every converted screen passes `enabled: !!schoolUuid` to its query, so
        // a uuid leaking out of a denied membership would fire a request the
        // user may not make.
        givenSchool('ready', false);
        renderWithProviders(<Probe />);

        expect(screen.getByText('uuid:brak')).toBeTruthy();
        expect(screen.queryByText('Zawartość ekranu')).toBeNull();
    });

    it('lets a permitted membership through with its uuid', () => {
        givenSchool('ready', true);
        renderWithProviders(<Probe />);

        expect(screen.getByText('uuid:school-1')).toBeTruthy();
        expect(screen.getByText('Zawartość ekranu')).toBeTruthy();
    });
});

describe('SchoolGate', () => {
    it('says "no permission", not "nothing here", when the section is denied', () => {
        // An empty state would claim the school has no vehicles, which is a
        // different sentence from "this is not yours".
        givenSchool('ready', false);
        renderWithProviders(<Probe />);

        expect(screen.getByText('Brak dostępu')).toBeTruthy();
        expect(
            screen.getByText(
                'Nie ta sekcja. Poproś właściciela szkoły o to uprawnienie.',
            ),
        ).toBeTruthy();
    });

    it('separates a failed membership load from working nowhere', () => {
        givenSchool('error');
        const { unmount } = renderWithProviders(<Probe />);
        expect(
            screen.getByText('Nie udało się wczytać danych szkoły.'),
        ).toBeTruthy();
        unmount();

        givenSchool('no-school');
        renderWithProviders(<Probe />);
        expect(screen.getByText('Brak szkoły')).toBeTruthy();
    });

    it('shows neither while the memberships are still resolving', () => {
        givenSchool('loading');
        renderWithProviders(<Probe />);

        expect(screen.queryByText('Brak szkoły')).toBeNull();
        expect(screen.queryByText('Zawartość ekranu')).toBeNull();
    });
});
