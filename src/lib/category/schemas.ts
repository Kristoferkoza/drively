import { z } from 'zod';

import { createRawSchema } from '../schemas/transforms';

const licenseCategoryIconKeySchema = z.enum(['bike', 'car', 'truck', 'bus']);

export const CATEGORY_VALUES = [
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
] as const;

export const licenseCategoryCodeSchema = z.enum(CATEGORY_VALUES);

const licenseCategorySchema = z.object({
    uuid: z.uuid(),
    name: licenseCategoryCodeSchema,
    description: z.string(),
    iconKey: licenseCategoryIconKeySchema,
    minAge: z.number().int().positive(),
});

const licenseCategoriesSchema = z.array(licenseCategorySchema);

export const rawLicenseCategoriesSchema = createRawSchema(
    licenseCategoriesSchema,
);

export type LicenseCategory = z.infer<typeof licenseCategorySchema>;
export type LicenseCategoryIconKey = z.infer<
    typeof licenseCategoryIconKeySchema
>;
export type LicenseCategoryCode = z.infer<typeof licenseCategoryCodeSchema>;
