import { z } from 'zod';

import { createRawSchema, dateSchema } from '../schemas/transforms';

const licenseCategoryIconKeySchema = z.enum([
    'bike',
    'car',
    'truck',
    'bus',
    'tram',
]);

export const CATEGORY_VALUES = [
    'AM',
    'A1',
    'A2',
    'A',
    'B1',
    'B',
    'B+E',
    'C1',
    'C1+E',
    'C',
    'C+E',
    'D1',
    'D1+E',
    'D',
    'D+E',
    'T',
    'PT',
] as const;

export const licenseCategoryCodeSchema = z.enum(CATEGORY_VALUES);

export const licenseEligibilitySchema = z.object({
    status: z.string(),
    minAgeYears: z.number().int().positive(),
    eligibleFrom: dateSchema.nullable(),
    licenseAgeDate: dateSchema.nullable(),
    canStartCourse: z.boolean(),
    canObtainLicense: z.boolean(),
    requiresGuardianConsent: z.boolean(),
    requiresMedicalCertificate: z.boolean(),
    requiresPsychologicalCertificate: z.boolean(),
    requiresExistingLicenseCategory: licenseCategoryCodeSchema.nullable(),
    requiredDocuments: z.array(z.string()),
    legalNotes: z.array(z.string()),
});

const licenseCategorySchema = z.object({
    uuid: z.uuid(),
    code: licenseCategoryCodeSchema,
    name: z.string(),
    description: z.string(),
    iconKey: licenseCategoryIconKeySchema,
    displayOrder: z.number().int().optional(),
    minAgeYears: z.number().int().positive(),
    minimumAgeNote: z.string().optional().default(''),
    courseStartOffsetMonths: z.number().int().positive().optional().default(3),
    allowsUnderageLicense: z.boolean().optional().default(false),
    underageRestrictionNote: z.string().optional().default(''),
    requiresGuardianConsentUnder18: z.boolean().optional().default(true),
    requiresMedicalCertificate: z.boolean().optional().default(true),
    requiresPsychologicalCertificate: z.boolean().optional().default(false),
    requiresExistingLicenseCategory: z.string().optional().default(''),
    existingLicenseMinYears: z.number().int().nullable().optional(),
    isProfessional: z.boolean().optional().default(false),
    professionalQualificationNote: z.string().optional().default(''),
    legalNote: z.string().optional().default(''),
    eligibility: licenseEligibilitySchema,
    // The regulation minimum, a new offer's suggestion and never a limit.
    minimumTheoryHours: z.number().int().nonnegative(),
    minimumPracticeHours: z.number().int().nonnegative(),
});

const licenseCategoriesSchema = z.array(licenseCategorySchema);

export const rawLicenseCategoriesSchema = createRawSchema(
    licenseCategoriesSchema,
);

export type LicenseEligibility = z.infer<typeof licenseEligibilitySchema>;
export type LicenseCategory = z.infer<typeof licenseCategorySchema>;
export type LicenseCategoryCode = z.infer<typeof licenseCategoryCodeSchema>;
