import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const driverZoneGlossaryTermSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    term: z.string(),
    description: z.string(),
    longDescription: z.string(),
    category: z.string(),
    sourceLabel: z.string(),
    sourceUrl: z.string(),
    updatedAt: dateTimeSchema,
});

export const driverZoneGlossaryTermsResponseSchema = z.object({
    items: z.array(driverZoneGlossaryTermSchema),
});

export type DriverZoneGlossaryTerm = z.infer<
    typeof driverZoneGlossaryTermSchema
>;
export type DriverZoneGlossaryTermsResponse = z.infer<
    typeof driverZoneGlossaryTermsResponseSchema
>;
