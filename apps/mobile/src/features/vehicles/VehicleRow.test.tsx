import { vehicleSchema } from '@/features/vehicles/api';
import { fireEvent, renderWithProviders, screen } from '@/test';

import { VehicleRow } from './VehicleRow';
import {
    describeValidity,
    isValidityExpired,
    nearestValidity,
} from './validity';

const noop = () => {};

const makeVehicle = (overrides: Record<string, unknown>) =>
    vehicleSchema.parse({
        uuid: 'v-1',
        brand: 'Toyota',
        model: 'Yaris',
        year: 2022,
        registrationNumber: 'WA 12345',
        licenseCategory: 'B',
        licenseCategoryName: 'Prawo jazdy kat. B',
        transmission: 'MANUAL',
        status: 'ACTIVE',
        inspectionValidUntil: '2099-12-31',
        insuranceValidUntil: '2099-12-31',
        autocascoValidUntil: null,
        serviceNotes: '',
        isActive: true,
        scheduledLessonsCount: 0,
        completedLessonsCount: 0,
        ...overrides,
    });

describe('isValidityExpired', () => {
    const today = new Date(2026, 0, 10); // 2026-01-10

    it('is false for a null date', () => {
        expect(isValidityExpired(null, today)).toBe(false);
    });

    it('is true strictly before today, false on/after today', () => {
        expect(isValidityExpired('2026-01-05', today)).toBe(true);
        expect(isValidityExpired('2026-01-10', today)).toBe(false); // equal
        expect(isValidityExpired('2026-02-01', today)).toBe(false);
    });
});

describe('nearestValidity', () => {
    const today = new Date(2026, 0, 10);

    it('names the expired paper before any that is merely due', () => {
        expect(
            nearestValidity(
                [
                    {
                        label: 'Przegląd',
                        genitive: 'przeglądu',
                        iso: '2026-01-20',
                        required: true,
                    },
                    {
                        label: 'OC',
                        genitive: 'ubezpieczenia OC',
                        iso: '2026-01-05',
                        required: true,
                    },
                ],
                today,
            ),
        ).toEqual({
            label: 'OC',
            genitive: 'ubezpieczenia OC',
            iso: '2026-01-05',
            required: true,
            expired: true,
        });
    });

    it('names the earliest of several expired papers', () => {
        expect(
            nearestValidity(
                [
                    {
                        label: 'Przegląd',
                        genitive: 'przeglądu',
                        iso: '2026-01-08',
                        required: true,
                    },
                    {
                        label: 'OC',
                        genitive: 'ubezpieczenia OC',
                        iso: '2026-01-02',
                        required: true,
                    },
                ],
                today,
            )?.label,
        ).toBe('OC');
    });

    it('falls back to the paper that expires soonest', () => {
        expect(
            nearestValidity(
                [
                    {
                        label: 'Przegląd',
                        genitive: 'przeglądu',
                        iso: '2027-05-01',
                        required: true,
                    },
                    {
                        label: 'OC',
                        genitive: 'ubezpieczenia OC',
                        iso: '2026-06-01',
                        required: true,
                    },
                ],
                today,
            ),
        ).toEqual({
            label: 'OC',
            genitive: 'ubezpieczenia OC',
            iso: '2026-06-01',
            required: true,
            expired: false,
        });
    });

    it('has nothing to say when no date is set', () => {
        expect(
            nearestValidity(
                [
                    {
                        label: 'AC',
                        genitive: 'autocasco',
                        iso: null,
                        required: false,
                    },
                ],
                today,
            ),
        ).toBeNull();
    });
});

describe('describeValidity', () => {
    const today = new Date(2026, 0, 10);
    const papers = (overrides: Record<string, string | null>) => [
        {
            label: 'Przegląd',
            genitive: 'przeglądu',
            iso: '2099-12-31',
            required: true,
            ...('Przegląd' in overrides ? { iso: overrides['Przegląd'] } : {}),
        },
        {
            label: 'OC',
            genitive: 'ubezpieczenia OC',
            iso: '2099-12-31',
            required: true,
            ...('OC' in overrides ? { iso: overrides.OC } : {}),
        },
        {
            label: 'AC',
            genitive: 'autocasco',
            iso: null,
            required: false,
            ...('AC' in overrides ? { iso: overrides.AC } : {}),
        },
    ];

    it('agrees the verb with a subject that does not change', () => {
        // "OC wygasł" glues a masculine verb to a neuter noun. Naming the
        // deadline instead keeps one form correct for all three papers.
        expect(describeValidity(papers({ OC: '2026-01-05' }), today)).toEqual({
            text: 'Termin ubezpieczenia OC minął 05.01.2026',
            alarming: true,
        });
        expect(
            describeValidity(papers({ Przegląd: '2026-01-05' }), today)?.text,
        ).toBe('Termin przeglądu minął 05.01.2026');
    });

    it('reports a required paper with no date before any date at all', () => {
        // The date that is there says nothing about the one that is missing,
        // and a row printing only the former reads as a car in order.
        expect(describeValidity(papers({ Przegląd: null }), today)).toEqual({
            text: 'Brak daty przeglądu',
            alarming: true,
        });
    });

    it('names both missing papers rather than only the first', () => {
        expect(
            describeValidity(papers({ Przegląd: null, OC: null }), today)?.text,
        ).toBe('Brak daty przeglądu i ubezpieczenia OC');
    });

    it('says nothing about autocasco, which a car need not carry', () => {
        expect(describeValidity(papers({}), today)).toEqual({
            text: 'Przegląd do 31.12.2099',
            alarming: false,
        });
    });
});

describe('VehicleRow', () => {
    it('shows the vehicle, plate, category and transmission', () => {
        renderWithProviders(
            <VehicleRow vehicle={makeVehicle({})} onPress={noop} />,
        );

        expect(screen.getByText('Toyota Yaris · 2022')).toBeTruthy();
        expect(screen.getByText('WA 12345 · kat. B · Manualna')).toBeTruthy();
    });

    it('leaves an available car unmarked, because most of them are', () => {
        // A badge on every row marks the rule and says nothing (DESIGN.md §5).
        renderWithProviders(
            <VehicleRow vehicle={makeVehicle({})} onPress={noop} />,
        );

        expect(screen.queryByText('Aktywny')).toBeNull();
    });

    it('names the expired paper, which is what stops the car being driven', () => {
        renderWithProviders(
            <VehicleRow
                vehicle={makeVehicle({ inspectionValidUntil: '2000-01-01' })}
                onPress={noop}
            />,
        );

        expect(
            screen.getByText('Termin przeglądu minął 01.01.2000'),
        ).toBeTruthy();
    });

    it('names the next date due when nothing has expired', () => {
        renderWithProviders(
            <VehicleRow
                vehicle={makeVehicle({
                    inspectionValidUntil: '2099-12-31',
                    insuranceValidUntil: '2098-06-30',
                })}
                onPress={noop}
            />,
        );

        expect(screen.getByText('OC do 30.06.2098')).toBeTruthy();
    });

    it('marks a vehicle in service with the shared status label', () => {
        renderWithProviders(
            <VehicleRow
                vehicle={makeVehicle({ status: 'SERVICE' })}
                onPress={noop}
            />,
        );

        // Label parity with web lib/status/vehicles.ts.
        expect(screen.getByText('Serwis')).toBeTruthy();
    });

    it('calls onPress when tapped', () => {
        const onPress = jest.fn();
        renderWithProviders(
            <VehicleRow vehicle={makeVehicle({})} onPress={onPress} />,
        );

        fireEvent.press(screen.getByLabelText('Toyota Yaris, Aktywny'));
        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
