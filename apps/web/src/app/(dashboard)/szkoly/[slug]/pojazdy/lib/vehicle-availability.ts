import type { SchoolVehicle } from './schemas';

// A retired vehicle still carrying scheduled lessons stays visible, so its lesson
// count keeps matching the fleet table instead of vanishing with it.
export const isVehicleVisibleInAvailability = (
    vehicle: Pick<SchoolVehicle, 'status' | 'scheduledLessonsCount'>,
): boolean => vehicle.status !== 'RETIRED' || vehicle.scheduledLessonsCount > 0;
