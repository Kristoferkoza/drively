import { z } from 'zod';

import { schoolSlugSchema } from '@/lib/schemas/transforms';

export const schoolBranchSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    street: z.string(),
    postalCode: z.string(),
    city: z.string(),
    isDefault: z.boolean(),
    isActive: z.boolean(),
    // School-wide memberships are deliberately not counted here: they reach
    // every branch, so counting them would make each branch look staffed by
    // people nobody assigned to it.
    staffCount: z.number().int().min(0),
});

export const schoolBranchesSchema = z.array(schoolBranchSchema);

export type SchoolBranch = z.infer<typeof schoolBranchSchema>;
export type SchoolBranches = z.infer<typeof schoolBranchesSchema>;

export const schoolBranchCreateSchema = z.object({
    schoolSlug: schoolSlugSchema,
    name: z.string().trim().min(1, { error: 'Podaj nazwę oddziału.' }).max(255),
    street: z.string().trim().max(255),
    postalCode: z.string().trim().max(16),
    city: z.string().trim().max(120),
});

export type SchoolBranchCreateInput = z.output<typeof schoolBranchCreateSchema>;
