import z from 'zod';

export const staffStatsSchema = z.object({
    totalCount: z.int(),
    presentCount: z.int(),
    absentCount: z.int(),
    pendingCount: z.int(),
});
