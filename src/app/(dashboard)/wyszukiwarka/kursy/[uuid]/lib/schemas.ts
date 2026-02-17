import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema } from '@/lib/schemas/transforms';
import z from 'zod';

const courseExtraSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string(),
    price: z.int(),
})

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

    courseExtras: z.array(courseExtraSchema),
    instructors: z.array(instructorSchema),
});

export const rawSchoolCourseSchema = createRawSchema(schoolCourseSchema)

export type SchoolCourse = z.infer<typeof schoolCourseSchema>
export type Instructor = z.infer<typeof instructorSchema>
export type CourseExtra = z.infer<typeof courseExtraSchema>
