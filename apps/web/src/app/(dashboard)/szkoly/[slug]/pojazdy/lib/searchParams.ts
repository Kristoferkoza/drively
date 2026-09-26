import { appendQueryString, schoolRoutes } from '@/lib/routes';

// The list opens the edit dialog of the vehicle this names.
export const getVehicleEditPath = (schoolSlug: string, vehicleUuid: string) =>
    appendQueryString(
        schoolRoutes.vehicles.format({ schoolSlug }),
        new URLSearchParams({ pojazd: vehicleUuid }),
    );

// A vehicle that is not on this list (another school, a stale link) opens nothing.
export const getOpenVehicleUuid = (
    value: string | string[] | undefined,
    vehicles: ReadonlyArray<{ uuid: string }>,
): string | null =>
    typeof value === 'string' && vehicles.some(({ uuid }) => uuid === value)
        ? value
        : null;
