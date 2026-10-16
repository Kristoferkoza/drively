import type { SchoolVehicle, SchoolVehicleFormInput } from '../../lib/schemas';

const getCurrentYear = () => new Date().getFullYear();

export const getVehicleFormDefaultValues = (
    schoolSlug: string,
    vehicle?: SchoolVehicle,
): SchoolVehicleFormInput => ({
    schoolSlug,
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
    autocascoValidUntil: vehicle?.autocascoValidUntil ?? '',
    serviceNotes: vehicle?.serviceNotes ?? '',
    branchUuid: '',
    expectedUpdatedAt: vehicle?.updatedAt,
});
