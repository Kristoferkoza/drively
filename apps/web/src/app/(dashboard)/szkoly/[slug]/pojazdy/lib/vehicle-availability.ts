import type { SchoolVehicle } from './schemas';

/**
 * Whether a vehicle belongs in the "Obłożenie pojazdów" utilization view.
 *
 * A retired vehicle with nothing left scheduled on it stays out of this
 * view - it is done, and docs/features/vehicles.md documents it dropping out
 * of this zestawienie. One that still carries scheduled lessons (taken out of
 * service, or retired, after those lessons were already booked) stays
 * visible instead, so its lesson count keeps matching the fleet table
 * (QA-WEB-071) rather than the vehicle and its lessons vanishing together.
 */
export const isVehicleVisibleInAvailability = (
    vehicle: Pick<SchoolVehicle, 'status' | 'scheduledLessonsCount'>,
): boolean => vehicle.status !== 'RETIRED' || vehicle.scheduledLessonsCount > 0;
