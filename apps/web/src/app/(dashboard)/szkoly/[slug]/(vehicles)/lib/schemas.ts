import z from 'zod';

export const vehiclesPreviewStatsSchema = z.object({
    allCount: z.int(),
    availableCount: z.int(),
    inServiceCount: z.int(),
    retiredCount: z.int(),
    // Cars with a paper lapsed or lapsing within 30 days, or no inspection or OC date.
    documentsDueCount: z.int(),
});
