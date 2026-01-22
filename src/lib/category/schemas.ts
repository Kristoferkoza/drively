import { z } from 'zod';

const licenseCategoryIconKeySchema = z.enum(['bike', 'car', 'truck', 'bus']);

const categorySchema = z.enum([
    'AM',
    'A1',
    'A2',
    'A',
    'B1',
    'B',
    'C',
    'C1',
    'D',
    'D1',
    'T',
    'B+E',
    'C+E',
    'C1+E',
    'D+E',
    'D1+E',
]);

export const licenseCategorySchema = z.object({
    uuid: z.uuid(),
    name: categorySchema,
    description: z.string(),
    iconKey: licenseCategoryIconKeySchema,
    minAge: z.number().int().positive(),
});

export const licenseCategoriesSchema = z.array(licenseCategorySchema);

export type LicenseCategory = z.infer<typeof licenseCategorySchema>;
export type LicenseCategoryIconKey = z.infer<
    typeof licenseCategoryIconKeySchema
>;
export type Category = z.infer<typeof categorySchema>;
