import type { SchoolVehicle } from './schemas';

/** Brand and model as one label, the way every vehicle surface names a car. */
export const getVehicleName = (vehicle: SchoolVehicle) =>
    `${vehicle.brand} ${vehicle.model}`.trim();

/** Two cars of the same model are otherwise alike; falls back when the plate is missing. */
export const getVehicleIdentityName = (vehicle: SchoolVehicle) => {
    const base = getVehicleName(vehicle);
    return vehicle.registrationNumber
        ? `${base} · ${vehicle.registrationNumber}`
        : base;
};
