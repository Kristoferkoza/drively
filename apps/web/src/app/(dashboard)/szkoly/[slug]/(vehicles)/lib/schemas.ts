import z from 'zod';

export const vehiclesPreviewStatsSchema = z.object({
    allCount: z.int(),
    availableCount: z.int(),
    inServiceCount: z.int(),
    retiredCount: z.int(),
});
