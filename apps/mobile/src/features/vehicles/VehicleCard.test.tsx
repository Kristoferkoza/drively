import { vehicleSchema } from '@/features/vehicles/api';
import { fireEvent, renderWithProviders, screen } from '@/test';

import { VehicleCard, isValidityExpired } from './VehicleCard';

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

describe('VehicleCard', () => {
    it('shows the vehicle, category, transmission and status', () => {
        renderWithProviders(<VehicleCard vehicle={makeVehicle({})} />);

        expect(screen.getByText('Toyota Yaris · 2022')).toBeTruthy();
        expect(screen.getByText('kat. B · Manualna')).toBeTruthy();
        expect(screen.getByText('Aktywny')).toBeTruthy();
    });

    it('flags an expired inspection date', () => {
        // 2000-01-01 is always in the past relative to the test run.
        renderWithProviders(
            <VehicleCard
                vehicle={makeVehicle({ inspectionValidUntil: '2000-01-01' })}
            />,
        );

        expect(
            screen.getByText(/Przegląd: 01\.01\.2000 \(wygasł\)/),
        ).toBeTruthy();
    });

    it('marks a vehicle in service with the shared status label', () => {
        renderWithProviders(
            <VehicleCard vehicle={makeVehicle({ status: 'SERVICE' })} />,
        );

        // Label parity with web lib/status/vehicles.ts (L26-DS-07).
        expect(screen.getByText('Serwis')).toBeTruthy();
    });

    it('calls onPress when tapped', () => {
        const onPress = jest.fn();
        renderWithProviders(
            <VehicleCard vehicle={makeVehicle({})} onPress={onPress} />,
        );

        fireEvent.press(screen.getByLabelText('Toyota Yaris, Aktywny'));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('shows the AC line only when autocasco is set (FLO-01)', () => {
        const { rerender } = renderWithProviders(
            <VehicleCard
                vehicle={makeVehicle({ autocascoValidUntil: null })}
            />,
        );
        expect(screen.queryByText(/^AC:/)).toBeNull();

        rerender(
            <VehicleCard
                vehicle={makeVehicle({ autocascoValidUntil: '2099-12-31' })}
            />,
        );
        expect(screen.getByText(/AC: 31\.12\.2099/)).toBeTruthy();
    });
});
