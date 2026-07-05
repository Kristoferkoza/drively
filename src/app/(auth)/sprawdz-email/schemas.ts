import { z } from 'zod';

type Translate = (key: string) => string;

export const createEmailVerificationRequestSchema = (t: Translate) =>
    z.object({ email: z.email({ error: t('invalidEmail') }) });

export type EmailVerificationRequestInput = z.input<
    ReturnType<typeof createEmailVerificationRequestSchema>
>;
export type EmailVerificationRequestData = z.output<
    ReturnType<typeof createEmailVerificationRequestSchema>
>;
