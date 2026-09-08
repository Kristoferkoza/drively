import {
    parseApiFieldErrors,
    type ParsedApiErrorResponse,
} from '@/lib/api-errors';

import type { SchoolVehicleFieldErrors, SchoolVehicleFormState } from './types';

type VehicleFieldName = keyof SchoolVehicleFieldErrors;

// Maps backend field keys (camelCase and snake_case) to the form field names so
// a backend rejection - e.g. a duplicate registration number - highlights the
// offending input instead of only showing a generic toast.
const VEHICLE_FIELD_MAP: Record<string, VehicleFieldName> = {
    brand: 'brand',
    model: 'model',
    year: 'year',
    registrationNumber: 'registrationNumber',
    registration_number: 'registrationNumber',
    licenseCategory: 'licenseCategory',
    license_category: 'licenseCategory',
    transmission: 'transmission',
    status: 'status',
    inspectionValidUntil: 'inspectionValidUntil',
    inspection_valid_until: 'inspectionValidUntil',
    insuranceValidUntil: 'insuranceValidUntil',
    insurance_valid_until: 'insuranceValidUntil',
    autocascoValidUntil: 'autocascoValidUntil',
    autocasco_valid_until: 'autocascoValidUntil',
    serviceNotes: 'serviceNotes',
    branchUuid: 'branchUuid',
    branch_uuid: 'branchUuid',
    service_notes: 'serviceNotes',
};

export const getVehicleErrorState = (
    error: ParsedApiErrorResponse | undefined,
    fallback: string,
): SchoolVehicleFormState => {
    const fieldErrors = error
        ? parseApiFieldErrors<VehicleFieldName>(error.raw, VEHICLE_FIELD_MAP)
        : {};

    return {
        success: false,
        message: error?.message ?? fallback,
        ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    };
};
