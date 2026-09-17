import z from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

/** One profile per person per category, so B and later C means two. The number is not the person. */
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

export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
export type CandidateProfileStatus = z.infer<
    typeof candidateProfileStatusSchema
>;
