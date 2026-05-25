import type { SchoolVehicle } from './schemas';

export interface SchoolVehicleMutationResult {
    success: boolean;
    status: number;
    vehicle?: SchoolVehicle;
}
