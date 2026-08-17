import { routePath } from '@/lib/routes/path';

export const candidateProfileApiPaths = {
    // No course in the path on purpose: the office issues a profile on the
    // candidate's own application, often before they pick a school.
    list: routePath('/api/v1/schools/my-candidate-profiles/'),
    detail: routePath('/api/v1/schools/my-candidate-profiles/{category}/'),
} as const;
