import { Alert } from 'react-native';

import { ApiError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import { VehicleEditForm } from './VehicleEditForm';
import { updateSchoolVehicle, type Vehicle } from './api';

/**
 * QA-MOBILE-020: the phone could read a vehicle, never correct it. These tests
 * cover the edit path this card adds: status, the three validity dates and
 * service notes, always resent alongside the fields the form does not expose
 * (brand/model/year/registration/category/transmission), because the backend
 * write serializer replaces any field it does not receive with that field's
 * own default rather than leaving it untouched.
 *
 * The last three pin what the redesign of this card got wrong once: the plate
 * printed twice on one screen, an effect line that outlived the save it was
 * warning about, and three clear buttons that all answered to the same name.
 */
jest.mock('./api', () => ({
    ...jest.requireActual('./api'),
    updateSchoolVehicle: jest.fn(),
}));

const mockedUpdate = updateSchoolVehicle as jest.MockedFunction<
    typeof updateSchoolVehicle
>;

const VEHICLE: Vehicle = {
    uuid: 'v-1',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2022,
    registrationNumber: 'WA 12345',
    licenseCategory: 'B',
    licenseCategoryName: 'Prawo jazdy kat. B',
    transmission: 'MANUAL',
    status: 'ACTIVE',
    inspectionValidUntil: '2026-12-01',
    insuranceValidUntil: null,
    autocascoValidUntil: null,
    serviceNotes: 'Bez uwag',
    isActive: true,
    scheduledLessonsCount: 3,
    completedLessonsCount: 40,
};

describe('VehicleEditForm', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('carries the read-only fields through unchanged when saving an edited field', async () => {
        mockedUpdate.mockResolvedValue({ ...VEHICLE, status: 'SERVICE' });
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        fireEvent.press(screen.getByText('Serwis'));
        fireEvent.press(screen.getByText('Zapisz zmiany'));

        await waitFor(() =>
            expect(mockedUpdate).toHaveBeenCalledWith('s-1', 'v-1', {
                brand: 'Toyota',
                model: 'Yaris',
                year: 2022,
                registrationNumber: 'WA 12345',
                licenseCategory: 'B',
                transmission: 'MANUAL',
                status: 'SERVICE',
                inspectionValidUntil: '2026-12-01',
                insuranceValidUntil: null,
                autocascoValidUntil: null,
                serviceNotes: 'Bez uwag',
            }),
        );
        expect(await screen.findByText('Zmiany zapisano.')).toBeTruthy();
    });

    it('clears a validity date to null and hides its own clear button', async () => {
        mockedUpdate.mockResolvedValue(VEHICLE);
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        expect(screen.getAllByText('Usuń datę')).toHaveLength(1);
        fireEvent.press(screen.getAllByText('Usuń datę')[0]);
        expect(screen.queryByText('Usuń datę')).toBeNull();

        fireEvent.press(screen.getByText('Zapisz zmiany'));

        await waitFor(() =>
            expect(mockedUpdate).toHaveBeenCalledWith(
                's-1',
                'v-1',
                expect.objectContaining({ inspectionValidUntil: null }),
            ),
        );
    });

    it('trims service notes before sending them', async () => {
        mockedUpdate.mockResolvedValue(VEHICLE);
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        fireEvent.changeText(
            screen.getByDisplayValue('Bez uwag'),
            '  Nowe opony  ',
        );
        fireEvent.press(screen.getByText('Zapisz zmiany'));

        await waitFor(() =>
            expect(mockedUpdate).toHaveBeenCalledWith(
                's-1',
                'v-1',
                expect.objectContaining({ serviceNotes: 'Nowe opony' }),
            ),
        );
    });

    it('asks for confirmation before retiring a vehicle, and only saves once confirmed', async () => {
        mockedUpdate.mockResolvedValue({ ...VEHICLE, status: 'RETIRED' });
        const alertSpy = jest.spyOn(Alert, 'alert');
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        fireEvent.press(screen.getByText('Wycofany'));
        fireEvent.press(screen.getByText('Zapisz zmiany'));

        expect(alertSpy).toHaveBeenCalledWith(
            'Wycofać pojazd?',
            expect.any(String),
            expect.any(Array),
        );
        expect(mockedUpdate).not.toHaveBeenCalled();

        const buttons = alertSpy.mock.calls[0][2];
        const confirm = buttons?.find((button) => button.text === 'Wycofuję');
        confirm?.onPress?.();

        await waitFor(() =>
            expect(mockedUpdate).toHaveBeenCalledWith(
                's-1',
                'v-1',
                expect.objectContaining({ status: 'RETIRED' }),
            ),
        );
    });

    it('does not ask again when editing an already-retired vehicle', async () => {
        const retiredVehicle: Vehicle = { ...VEHICLE, status: 'RETIRED' };
        mockedUpdate.mockResolvedValue(retiredVehicle);
        const alertSpy = jest.spyOn(Alert, 'alert');
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={retiredVehicle} />,
        );

        fireEvent.press(screen.getByText('Zapisz zmiany'));

        await waitFor(() => expect(mockedUpdate).toHaveBeenCalled());
        expect(alertSpy).not.toHaveBeenCalled();
    });

    it('shows the backend message and keeps the draft when the save fails', async () => {
        mockedUpdate.mockRejectedValue(
            new ApiError(400, 'Nieprawidłowa data.', {
                inspectionValidUntil: ['Nieprawidłowa data.'],
            }),
        );
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        fireEvent.press(screen.getByText('Zapisz zmiany'));

        expect(await screen.findByText('Nieprawidłowa data.')).toBeTruthy();
        expect(screen.queryByText('Zmiany zapisano.')).toBeNull();
    });

    // The screen this card renders into puts the plate in the header's eyebrow
    // and dropped the card that repeated it, so printing it here would say the
    // registration twice on one screen.
    it('leaves the registration number to the screen header', () => {
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        expect(screen.queryByText('WA 12345')).toBeNull();
    });

    it('names what a newly chosen status will do, and stops once it is saved', async () => {
        mockedUpdate.mockResolvedValue({ ...VEHICLE, status: 'SERVICE' });
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        expect(screen.queryByText(/^Po zapisie/)).toBeNull();

        fireEvent.press(screen.getByText('Serwis'));
        expect(screen.getByText(/^Po zapisie/)).toBeTruthy();

        fireEvent.press(screen.getByText('Zapisz zmiany'));

        // `vehicle` still carries the old status until the invalidated query
        // comes back, so this is where the card used to promise a change and
        // report it saved at the same time.
        expect(await screen.findByText('Zmiany zapisano.')).toBeTruthy();
        expect(screen.queryByText(/^Po zapisie/)).toBeNull();
    });

    it('gives each clear button the name of the date it empties', () => {
        renderWithProviders(
            <VehicleEditForm
                schoolUuid="s-1"
                vehicle={{ ...VEHICLE, insuranceValidUntil: '2027-01-31' }}
            />,
        );

        expect(screen.getByLabelText('Usuń datę przeglądu')).toBeTruthy();
        expect(screen.getByLabelText('Usuń datę OC')).toBeTruthy();
        expect(screen.queryByLabelText('Usuń datę AC')).toBeNull();
    });
});
