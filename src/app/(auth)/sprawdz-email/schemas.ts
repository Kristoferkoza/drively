import { z } from 'zod';

export const emailVerificationRequestSchema = z.object({
    email: z.email(),
});

export type EmailVerificationRequestInput = z.input<
    typeof emailVerificationRequestSchema
>;
export type EmailVerificationRequestData = z.output<
    typeof emailVerificationRequestSchema
>;
