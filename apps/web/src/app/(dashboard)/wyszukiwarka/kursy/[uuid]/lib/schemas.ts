import z from 'zod';

import {
    licenseCategoryCodeSchema,
    licenseEligibilitySchema,
} from '@/lib/category';
import { COURSE_THEORY_MODES } from '@/lib/course-theory-options';
import { courseVariantSchema } from '@/lib/course-variants';
import { createRawSchema } from '@/lib/schemas/transforms';
import { publicSchoolServiceFieldsSchema } from '@/lib/school-services';

const courseTheoryOptionSchema = z.object({
    uuid: z.uuid().optional().nullable(),
    mode: z.enum(COURSE_THEORY_MODES),
    name: z.string(),
    description: z.string().optional().default(''),
    priceDelta: z.int().default(0),
    isDefault: z.boolean().optional().default(false),
});

const courseServiceAddonSchema = publicSchoolServiceFieldsSchema.extend({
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
    // QA-WEB-086. The legal first aid minimum already folded into theoryHours
    // (e.g. 4 of the 30 hours advertised for cat. B), so the offer and
    // checkout screens can name the breakdown before the buyer pays.
    firstAidHours: z.int(),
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
    // QA-WEB-083. Whether the school's billing account is active enough to
    // take money; gates the enrollment CTA before checkout rather than
    // letting the last click discover it.
    schoolAcceptsPayments: z.boolean(),
});

export const rawSchoolCourseSchema = createRawSchema(schoolCourseSchema);

export type CourseTheoryOption = z.infer<typeof courseTheoryOptionSchema>;
export type CourseVariant = z.infer<typeof courseVariantSchema>;
export type SchoolCourse = z.infer<typeof schoolCourseSchema>;
export type Instructor = z.infer<typeof instructorSchema>;
export type CourseServiceAddon = z.infer<typeof courseServiceAddonSchema>;
