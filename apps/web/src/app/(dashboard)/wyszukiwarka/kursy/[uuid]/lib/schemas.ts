import z from 'zod';

import {
    licenseCategoryCodeSchema,
    licenseEligibilitySchema,
} from '@/lib/category';
import { COURSE_THEORY_MODES } from '@/lib/course-theory-options';
import { COURSE_VARIANT_TYPES } from '@/lib/course-variants';
import { createRawSchema } from '@/lib/schemas/transforms';
import {
    schoolServiceDiscountRuleSchema,
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from '@/lib/school-services';

const courseTheoryOptionSchema = z.object({
    uuid: z.uuid().optional().nullable(),
    mode: z.enum(COURSE_THEORY_MODES),
    name: z.string(),
    description: z.string().optional().default(''),
    priceDelta: z.int().default(0),
    isDefault: z.boolean().optional().default(false),
});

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
    studentPrice: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .optional()
        .default(null),
    studentDiscountRules: z
        .array(schoolServiceDiscountRuleSchema)
        .optional()
        .default([]),
    usesStudentPricing: z.boolean().optional().default(false),
    availableAsCourseAddon: z.boolean(),
    availableStandalone: z.boolean(),
});

const instructorSchema = z.object({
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
    theoryOptions: z.array(courseTheoryOptionSchema).optional().default([]),
    serviceAddons: z.array(courseServiceAddonSchema),
    instructors: z.array(instructorSchema),
    requirements: licenseEligibilitySchema,
    // L26-MKT-04. null is "the school never stated a capacity"; the checkout
    // says nothing rather than inventing a number.
    seatsLeft: z.coerce.number().int().nullable().optional().default(null),
});

export const rawSchoolCourseSchema = createRawSchema(schoolCourseSchema);

export type CourseTheoryOption = z.infer<typeof courseTheoryOptionSchema>;
export type CourseVariant = z.infer<typeof courseVariantSchema>;
export type SchoolCourse = z.infer<typeof schoolCourseSchema>;
export type Instructor = z.infer<typeof instructorSchema>;
export type CourseServiceAddon = z.infer<typeof courseServiceAddonSchema>;
