import { z } from 'zod';

export const licenseCategoryIconKeySchema = z.enum([
    'bike',
    'car',
    'truck',
    'bus',
]);
export type LicenseCategoryIconKey = z.infer<
    typeof licenseCategoryIconKeySchema
>;

export const licenseCategorySchema = z.object({
    id: z.uuid(),
    name: z.string().min(1),
    description: z.string().min(1),
    iconKey: licenseCategoryIconKeySchema,
    minAge: z.number().int().positive(),
});

export const licenseCategoriesSchema = z.array(licenseCategorySchema);

export type LicenseCategory = z.infer<typeof licenseCategorySchema>;
