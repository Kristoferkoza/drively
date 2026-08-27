import type { SchoolVehicle } from './schemas';

/** Brand and model as one label, the way every vehicle surface names a car. */
export const getVehicleName = (vehicle: SchoolVehicle) =>
    `${vehicle.brand} ${vehicle.model}`.trim();

/**
 * Brand, model and plate as one label, for a surface that identifies one
 * vehicle among several rather than listing every vehicle's own plate column
 * (QA-WEB-069). Two cars of the same model are otherwise indistinguishable in
 * the Dostępność and Serwis panels: falls back to `getVehicleName` when the
 * plate is missing.
 */
export const getVehicleIdentityName = (vehicle: SchoolVehicle) => {
    const base = getVehicleName(vehicle);
    return vehicle.registrationNumber
        ? `${base} · ${vehicle.registrationNumber}`
        : base;
};
