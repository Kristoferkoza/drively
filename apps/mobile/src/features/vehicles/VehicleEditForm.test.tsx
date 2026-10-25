import { Alert } from 'react-native';

import { ApiError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import { VehicleEditForm } from './VehicleEditForm';
import { updateSchoolVehicle, type Vehicle } from './api';

// The edit path always resends the fields the form does not expose, because the
// backend write serializer replaces any field it does not receive with that field's
// own default. The last three tests pin what the redesign of this card got wrong.
jest.mock('./api', () => ({
    ...jest.requireActual<object>('./api'),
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
    updatedAt: '2026-10-20T09:15:00.123456+02:00',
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
                expectedUpdatedAt: '2026-10-20T09:15:00.123456+02:00',
            }),
        );
        expect(await screen.findByText('Zmiany zapisano.')).toBeTruthy();
    });

    it('shows the backend refusal when the vehicle changed in the meantime', async () => {
        mockedUpdate.mockRejectedValue(
            new ApiError(409, 'Conflict', {
                detail: 'Ten wpis zmienił się, zanim zapisałeś swoje zmiany.',
            }),
        );
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        fireEvent.press(screen.getByText('Zapisz zmiany'));

        expect(
            await screen.findByText(
                'Ten wpis zmienił się, zanim zapisałeś swoje zmiany.',
            ),
        ).toBeTruthy();
    });

    it("takes a newer read as the draft, so a colleague's edit is not undone", async () => {
        mockedUpdate.mockResolvedValue(VEHICLE);
        const { rerender } = renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );
        fireEvent.changeText(
            screen.getByDisplayValue('Bez uwag'),
            'Stary szkic',
        );

        const newer: Vehicle = {
            ...VEHICLE,
            serviceNotes: 'Wymiana klocków',
            updatedAt: '2026-10-20T10:00:00.000000+02:00',
        };
        rerender(<VehicleEditForm schoolUuid="s-1" vehicle={newer} />);
        expect(screen.getByDisplayValue('Wymiana klocków')).toBeTruthy();
        fireEvent.press(screen.getByText('Zapisz zmiany'));

        await waitFor(() =>
            expect(mockedUpdate).toHaveBeenCalledWith(
                's-1',
                'v-1',
                expect.objectContaining({
                    serviceNotes: 'Wymiana klocków',
                    expectedUpdatedAt: '2026-10-20T10:00:00.000000+02:00',
                }),
            ),
        );
    });

    it('keeps saying the save landed once its own refetch arrives', async () => {
        const updated: Vehicle = {
            ...VEHICLE,
            status: 'SERVICE',
            updatedAt: '2026-10-20T10:00:00.000000+02:00',
        };
        mockedUpdate.mockResolvedValue(updated);
        const { rerender } = renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        fireEvent.press(screen.getByText('Serwis'));
        fireEvent.press(screen.getByText('Zapisz zmiany'));
        expect(await screen.findByText('Zmiany zapisano.')).toBeTruthy();

        rerender(<VehicleEditForm schoolUuid="s-1" vehicle={updated} />);
        expect(screen.getByText('Zmiany zapisano.')).toBeTruthy();
    });

    it('clears a validity date to null and hides its own clear button', async () => {
        mockedUpdate.mockResolvedValue(VEHICLE);
        renderWithProviders(
            <VehicleEditForm schoolUuid="s-1" vehicle={VEHICLE} />,
        );

        expect(screen.getAllByText('Usuń datę')).toHaveLength(1);
        fireEvent.press(screen.getByText('Usuń datę'));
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

        const buttons = alertSpy.mock.calls[0]?.[2];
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
