import { z } from 'zod';

import { registrationSharedFieldsSchema } from '@/lib/auth/registration-fields';

const socialProviderSchema = z.enum(['google', 'facebook']);
const socialLockedFieldSchema = z.enum(['email', 'firstName', 'lastName']);

export const socialOnboardingPreviewSchema = z.object({
    provider: socialProviderSchema,
    email: z.email(),
    firstName: z.string(),
    lastName: z.string(),
    avatarUrl: z.string(),
    lockedFields: z.array(socialLockedFieldSchema),
});

export const socialOnboardingSchema = registrationSharedFieldsSchema;

export type SocialOnboardingPreview = z.infer<
    typeof socialOnboardingPreviewSchema
>;
export type SocialOnboardingFormValues = z.infer<typeof socialOnboardingSchema>;
export type SocialOnboardingApiPayload = Omit<
    SocialOnboardingFormValues,
    'email'
> & {
    token: string;
};
