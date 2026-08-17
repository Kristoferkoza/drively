import z from 'zod';

import { PKK_DIGITS, toPkkDigits } from '@/lib/pkk';
import { createRawSchema } from '@/lib/schemas/transforms';

/**
 * The candidate driver profile (PKK) as the backend reports it.
 *
 * One profile belongs to a person and to one licence category, so somebody doing
 * B and later C holds two of them, with two numbers. The number identifies the
 * profile, never the person.
 */
const CANDIDATE_PROFILE_STATUSES = [
    'AWAITING',
    'AVAILABLE',
    'BLOCKED',
    'ARCHIVED',
] as const;

const candidateProfileStatusSchema = z.enum(CANDIDATE_PROFILE_STATUSES);

const candidateProfileSchema = z.object({
    uuid: z.uuid(),
    category: z.string().min(1),
    // Empty until the office issues one: the profile exists from the moment the
    // candidate applies, and the number arrives up to two working days later.
    pkkNumber: z.string(),
    status: candidateProfileStatusSchema,
    issuedAt: z.string().nullable(),
    blockedBySchool: z.string().nullable(),
});

export const rawCandidateProfilesSchema = createRawSchema(
    z.array(candidateProfileSchema),
);

export const rawCandidateProfileSchema = createRawSchema(
    candidateProfileSchema,
);

/**
 * The number is all the candidate may say; the state is the school's doing.
 *
 * Twenty digits exactly, unlike the school's readiness form, which accepts an
 * empty field: there the number is one entry among many the office records, here
 * a row without a number would save nothing at all.
 */
export const candidateProfileFormSchema = z.object({
    category: z.string().min(1, { error: 'Wybierz kategorię' }),
    pkkNumber: z
        .string()
        .transform(toPkkDigits)
        .pipe(
            z.string().length(PKK_DIGITS, {
                error: `Numer PKK ma ${PKK_DIGITS} cyfr`,
            }),
        ),
});

export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
export type CandidateProfileStatus = z.infer<
    typeof candidateProfileStatusSchema
>;
export type CandidateProfileFormInput = z.infer<
    typeof candidateProfileFormSchema
>;
