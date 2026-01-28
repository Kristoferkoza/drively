import { z } from 'zod';

import { licenseCategoryCodeSchema } from '../category';
import { courseSchema } from '../course/schemas';
import { instructorSchema } from '../instructor/schemas';
import { reviewSchema } from '../review/schemas';
import { vehicleSchema } from '../vehicle/schemas';

const drivingSchoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    address: z.string(),
    city: z.string(),
    categories: z.array(licenseCategoryCodeSchema),
    imageUrl: z.string(),
    rating: z.number(),
    passRate: z.number(),
    courses: z.array(courseSchema),
});

export const drivingSchoolDetailsSchema = drivingSchoolSchema.extend({
    description: z.string(),
    phone: z.string(),
    email: z.email(),
    openingHours: z.string(),
    website: z.string().optional(),
    reviewCount: z.number(),
    refundPolicy: z.string(),
    instructors: z.array(instructorSchema),
    vehicles: z.array(vehicleSchema),
    reviews: z.array(reviewSchema),
});

export const drivingSchoolsSchema = z.object({
    items: z.array(drivingSchoolSchema),
    totalCount: z.int(),
});

export type DrivingSchool = z.infer<typeof drivingSchoolSchema>;
export type DrivingSchools = z.infer<typeof drivingSchoolsSchema>;

export type DrivingSchoolDetails = z.infer<typeof drivingSchoolDetailsSchema>;
