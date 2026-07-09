import { z } from 'zod';

export const paymentCommissionPolicySnapshotSchema = z.object({
    policyCode: z.string(),
    policyName: z.string(),
    rate: z.string(),
    fixedFeeAmount: z.number().int().nonnegative(),
    minFeeAmount: z.number().int().nonnegative(),
    maxFeeAmount: z.number().int().nonnegative().nullable(),
});

export const paymentProviderFeePolicySnapshotSchema = z.object({
    policyCode: z.string(),
    policyName: z.string(),
    provider: z.string(),
    rate: z.string(),
    fixedFeeAmount: z.number().int().nonnegative(),
    minFeeAmount: z.number().int().nonnegative(),
    maxFeeAmount: z.number().int().nonnegative().nullable(),
});
