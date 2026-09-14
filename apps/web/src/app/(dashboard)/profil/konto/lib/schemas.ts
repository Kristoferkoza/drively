import z from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import { courseStatusSchema as accountStatusSchema } from '@/lib/status/courses';

const verificationStatusSchema = z.enum(['VERIFIED', 'PENDING', 'UNVERIFIED']);

export const userAccountSchema = z.object({
    createdAt: dateTimeSchema,
    lastLoginAt: dateTimeSchema.nullable(),
    status: accountStatusSchema,
    verificationStatus: verificationStatusSchema,
    emailVerifiedAt: dateTimeSchema.nullable().optional(),
    twoFactorEnabled: z.boolean(),
    lastPasswordChangeAt: dateTimeSchema.nullable(),
});

export type UserAccount = z.output<typeof userAccountSchema>;
