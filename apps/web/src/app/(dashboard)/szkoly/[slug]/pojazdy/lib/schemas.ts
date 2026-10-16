import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { schoolSlugSchema } from '@/lib/schemas/transforms';

const vehicleStatusSchema = z.enum(['ACTIVE', 'SERVICE', 'RETIRED']);
const vehicleTransmissionSchema = z.enum(['MANUAL', 'AUTOMATIC']);

export const schoolVehicleSchema = z.object({
    uuid: z.uuid(),
    brand: z.string(),
    model: z.string(),
    year: z.number().int(),
    registrationNumber: z.string().default(''),
    licenseCategory: licenseCategoryCodeSchema,
    licenseCategoryName: z.string().default(''),
    transmission: vehicleTransmissionSchema,
    status: vehicleStatusSchema,
    inspectionValidUntil: z.string().nullable(),
    insuranceValidUntil: z.string().nullable(),
    autocascoValidUntil: z.string().nullable(),
    serviceNotes: z.string().default(''),
    isActive: z.boolean(),
    updatedAt: z.string(),
    scheduledLessonsCount: z.number().int().nonnegative(),
    completedLessonsCount: z.number().int().nonnegative(),
});

export const schoolVehiclesSchema = z.array(schoolVehicleSchema);

// Counted by the backend function the hub tile and the fleet report read.
export const schoolVehicleSummarySchema = z.object({
    totalCount: z.number().int(),
    activeCount: z.number().int(),
    inServiceCount: z.number().int(),
    retiredCount: z.number().int(),
});

export const schoolVehicleFormSchema = z.object({
    schoolSlug: schoolSlugSchema,
    vehicleUuid: z.uuid().optional(),
    brand: z.string().trim().min(2).max(120),
    model: z.string().trim().min(1).max(120),
    year: z.coerce.number().int().min(1950).max(2100),
    registrationNumber: z
        .string()
        .trim()
        .min(1, 'Podaj numer rejestracyjny.')
        .max(32),
    licenseCategory: licenseCategoryCodeSchema,
    transmission: vehicleTransmissionSchema,
    status: vehicleStatusSchema,
    inspectionValidUntil: z.string().trim().optional().nullable(),
    insuranceValidUntil: z.string().trim().optional().nullable(),
    autocascoValidUntil: z.string().trim().optional().nullable(),
    serviceNotes: z.string().trim().max(2000).default(''),
    // Optional here, required by the dialog only when the office has
    // more than one branch to choose between, the same rule the learner
    // enrolment, the theory class and the office task follow.
    branchUuid: z.string().optional(),
    expectedUpdatedAt: z.string().optional(),
});

export type SchoolVehicle = z.infer<typeof schoolVehicleSchema>;
export type SchoolVehicleSummary = z.infer<typeof schoolVehicleSummarySchema>;
export type SchoolVehicleFormInput = z.infer<typeof schoolVehicleFormSchema>;
export type VehicleStatus = z.infer<typeof vehicleStatusSchema>;
export type VehicleTransmission = z.infer<typeof vehicleTransmissionSchema>;
