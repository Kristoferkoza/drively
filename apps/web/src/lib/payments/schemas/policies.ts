import { z } from 'zod';

export const paymentCommissionPolicySnapshotSchema = z.object({
    policyCode: z.string(),
    policyName: z.string(),
    rate: z.string(),
    fixedFeeAmount: z.number().int().nonnegative(),
    minFeeAmount: z.number().int().nonnegative(),
    maxFeeAmount: z.number().int().nonnegative().nullable(),
});

// The provider's fee is the same policy, named for the operator that charges it.
export const paymentProviderFeePolicySnapshotSchema =
    paymentCommissionPolicySnapshotSchema.extend({ provider: z.string() });
