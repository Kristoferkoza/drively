import type { ParsedApiErrorResponse } from '@/lib/api-errors';
import type { FormState } from '@/types/formState';

import type { SchoolVehicle } from './schemas';

export interface SchoolVehicleMutationResult {
    success: boolean;
    status: number;
    vehicle?: SchoolVehicle;
    error?: ParsedApiErrorResponse;
}

export interface SchoolVehicleFieldErrors {
    brand?: string;
    model?: string;
    year?: string;
    registrationNumber?: string;
    licenseCategory?: string;
    transmission?: string;
    status?: string;
    inspectionValidUntil?: string;
    insuranceValidUntil?: string;
    autocascoValidUntil?: string;
    serviceNotes?: string;
    // QA-46: the resolver refuses a branch outside the creator's reach and asks
    // for one when there is a choice, both under this key.
    branchUuid?: string;
}

export interface SchoolVehicleFormState extends FormState {
    fieldErrors?: SchoolVehicleFieldErrors;
}
