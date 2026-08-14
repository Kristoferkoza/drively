import type { SchoolVehicle } from './schemas';

/** Brand and model as one label, the way every vehicle surface names a car. */
export const getVehicleName = (vehicle: SchoolVehicle) =>
    `${vehicle.brand} ${vehicle.model}`.trim();
