import { z } from 'zod';

export const driverZoneJobOfferTypeSchema = z.enum([
    'DRIVER_CATEGORY_B',
    'DELIVERY_DRIVER',
    'COURIER',
    'VAN_DRIVER',
    'DRIVER_CATEGORY_C',
    'DRIVER_CATEGORY_CE',
    'BUS_DRIVER',
    'INTERNATIONAL_TRANSPORT',
    'LOCAL_TRANSPORT',
    'SEASONAL_WORK',
    'INTERNSHIP',
]);

export const driverZoneJobWorkModeSchema = z.enum([
    'LOCAL',
    'NATIONAL',
    'INTERNATIONAL',
    'MIXED',
]);

export const driverZoneJobExperienceLevelSchema = z.enum([
    'NO_EXPERIENCE',
    'EXPERIENCE_WELCOME',
    'EXPERIENCE_REQUIRED',
    'PROFESSIONAL_EXPERIENCE',
]);

export const driverZoneEmployerVerificationStatusSchema = z.enum([
    'UNVERIFIED',
    'VERIFIED_COMPANY',
    'DRIVELY_PARTNER',
]);

export const driverZoneJobContractTypeSchema = z.enum([
    'EMPLOYMENT_CONTRACT',
    'B2B',
    'MANDATE_CONTRACT',
    'TEMPORARY_CONTRACT',
]);

export const driverZoneJobSalaryRangeSchema = z.enum([
    'UP_TO_6000',
    'FROM_6000_TO_9000',
    'FROM_9000_TO_12000',
    'FROM_12000',
]);

export type DriverZoneJobOfferType = z.infer<
    typeof driverZoneJobOfferTypeSchema
>;
export type DriverZoneJobWorkMode = z.infer<
    typeof driverZoneJobWorkModeSchema
>;
export type DriverZoneJobExperienceLevel = z.infer<
    typeof driverZoneJobExperienceLevelSchema
>;
export type DriverZoneEmployerVerificationStatus = z.infer<
    typeof driverZoneEmployerVerificationStatusSchema
>;
export type DriverZoneJobContractType = z.infer<
    typeof driverZoneJobContractTypeSchema
>;
export type DriverZoneJobSalaryRange = z.infer<
    typeof driverZoneJobSalaryRangeSchema
>;
