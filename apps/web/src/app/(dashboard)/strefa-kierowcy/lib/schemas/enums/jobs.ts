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

export const driverZoneJobContractTypeSchema = z.enum([
    'EMPLOYMENT_CONTRACT',
    'B2B',
    'MANDATE_CONTRACT',
    'TEMPORARY_CONTRACT',
]);
