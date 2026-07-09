import type { SchoolVehicle, SchoolVehicleFormInput } from '../../lib/schemas';

const getCurrentYear = () => new Date().getFullYear();

export const getVehicleFormDefaultValues = (
    schoolUuid: string,
    vehicle?: SchoolVehicle,
): SchoolVehicleFormInput => ({
    schoolUuid,
    vehicleUuid: vehicle?.uuid,
    brand: vehicle?.brand ?? '',
    model: vehicle?.model ?? '',
    year: vehicle?.year ?? getCurrentYear(),
    registrationNumber: vehicle?.registrationNumber ?? '',
    licenseCategory: vehicle?.licenseCategory ?? 'B',
    transmission: vehicle?.transmission ?? 'MANUAL',
    status: vehicle?.status ?? 'ACTIVE',
    inspectionValidUntil: vehicle?.inspectionValidUntil ?? '',
    insuranceValidUntil: vehicle?.insuranceValidUntil ?? '',
    serviceNotes: vehicle?.serviceNotes ?? '',
});
