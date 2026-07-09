import z from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const accountStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);
export const verificationStatusSchema = z.enum([
    'VERIFIED',
    'PENDING',
    'UNVERIFIED',
]);

export const userAccountSchema = z
    .object({
        createdAt: dateTimeSchema,
        lastLoginAt: dateTimeSchema.nullable(),
        status: accountStatusSchema,
        verificationStatus: verificationStatusSchema,
        emailVerifiedAt: dateTimeSchema.nullable().optional(),
        twoFactorEnabled: z.boolean(),
        lastPasswordChangeAt: dateTimeSchema.nullable(),
    })
    .transform((account) => ({
        ...account,
        isVerified: account.verificationStatus === 'VERIFIED',
    }));

export type UserAccount = z.output<typeof userAccountSchema>;
