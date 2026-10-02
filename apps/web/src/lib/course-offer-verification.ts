import { z } from 'zod';

// The badge, the price source and the next intake are Drively's answer, so every reader only
// parses them; the defaults keep an older response parsing and stay on the cautious side.
export const courseOfferVerificationSchema = z.object({
    isVerified: z.boolean().optional().default(false),
    verifiedAt: z.string().nullable().optional().default(null),
    priceSource: z.string().optional().default(''),
    priceSourceLabel: z.string().optional().default(''),
    nextCourseStart: z.string().nullable().optional().default(null),
});
