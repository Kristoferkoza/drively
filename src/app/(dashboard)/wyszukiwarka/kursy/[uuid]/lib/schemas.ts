import z from 'zod';

import {
    licenseCategoryCodeSchema,
    licenseEligibilitySchema,
} from '@/lib/category';
import { COURSE_VARIANT_TYPES } from '@/lib/course-variants';
import {
    schoolServiceDiscountRuleSchema,
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from '@/lib/school-services';
import { createRawSchema } from '@/lib/schemas/transforms';

const courseVariantSchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.int().nonnegative(),
    theoryHours: z.int().nonnegative(),
    practiceHours: z.int().nonnegative(),
    isDefault: z.boolean().optional().default(false),
    acceptsEnrollments: z.boolean().optional().default(true),
});

const courseExtraDiscountRuleSchema = z.object({
    minQuantity: z.int().positive(),
    unitPrice: z.int().nonnegative(),
});

const courseExtraSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string(),
    price: z.int().nonnegative(),
    unitLabel: z.string().default('szt.'),
    minQuantity: z.int().positive().default(1),
    maxQuantity: z.int().positive().default(1),
    discountRules: z.array(courseExtraDiscountRuleSchema).default([]),
});

const courseServiceAddonSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string().optional().default(''),
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    categories: z.array(licenseCategoryCodeSchema).default([]),
    price: z.int().nonnegative(),
    unitLabel: z.string().default('szt.'),
    minQuantity: z.int().positive().default(1),
    maxQuantity: z.int().positive().default(1),
    discountRules: z.array(schoolServiceDiscountRuleSchema).default([]),
    availableAsCourseAddon: z.boolean(),
    availableStandalone: z.boolean(),
});

export const instructorSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    rating: z.number().min(0).max(5),
    categories: z.array(licenseCategoryCodeSchema),
});

const schoolCourseSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    category: licenseCategoryCodeSchema,
    theoryHours: z.int(),
    practiceHours: z.int(),
    price: z.int(),
    schoolUuid: z.uuid(),
    variants: z.array(courseVariantSchema).optional().default([]),
    courseExtras: z.array(courseExtraSchema),
    serviceAddons: z.array(courseServiceAddonSchema),
    instructors: z.array(instructorSchema),
    requirements: licenseEligibilitySchema,
});

export const rawSchoolCourseSchema = createRawSchema(schoolCourseSchema);

export type CourseVariant = z.infer<typeof courseVariantSchema>;
export type SchoolCourse = z.infer<typeof schoolCourseSchema>;
export type Instructor = z.infer<typeof instructorSchema>;
export type CourseExtra = z.infer<typeof courseExtraSchema>;
export type CourseServiceAddon = z.infer<typeof courseServiceAddonSchema>;
