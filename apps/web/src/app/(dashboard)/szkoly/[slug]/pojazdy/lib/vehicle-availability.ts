import type { SchoolVehicle } from './schemas';

// A retired vehicle with nothing left scheduled stays out of the utilization
// view: it is done, and the feature documentation says so. One that still
// carries scheduled lessons stays visible, so its lesson count keeps matching
// the fleet table rather than the vehicle and its lessons vanishing together.
export const isVehicleVisibleInAvailability = (
    vehicle: Pick<SchoolVehicle, 'status' | 'scheduledLessonsCount'>,
): boolean => vehicle.status !== 'RETIRED' || vehicle.scheduledLessonsCount > 0;
