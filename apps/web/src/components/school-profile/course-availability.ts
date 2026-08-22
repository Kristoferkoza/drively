import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';

import type { LicenseCategory, LicenseEligibility } from '@/lib/category';
import { getLicenseEligibilityUnavailableReason } from '@/lib/category/eligibility';

interface CourseAvailability {
    isDisabled: boolean;
    reason: string | null;
}

interface CourseAvailabilityOptions {
    category?: Pick<LicenseCategory, 'existingLicenseMinYears'>;
}

/**
 * Whether a course row may be picked, and why not when it may not.
 *
 * `MISSING_BIRTH_DATE` is the answer the backend gives for **anyone without a
 * profile**, which includes every anonymous visitor on the public catalogue.
 * Reading it there as "Niedostępny" told a stranger from a search engine that a
 * course they are perfectly entitled to take is closed to them, and pointed
 * them at a profile field they have no account to fill in. It means "we do not
 * know your age yet", and the age gate belongs at enrolment, where the account
 * exists because signing up is required to enrol anyway.
 *
 * Every other reason still blocks on both surfaces: a category that requires
 * holding another licence is a fact about the course, not about the session.
 */
export const resolveCourseAvailability = (
    eligibility: LicenseEligibility,
    capabilities: SchoolSearchCapabilities,
    options: CourseAvailabilityOptions = {},
): CourseAvailability => {
    if (eligibility.canStartCourse) {
        return { isDisabled: false, reason: null };
    }

    const isUnknownRatherThanRefused =
        capabilities.fetcher === 'public' &&
        eligibility.status === 'MISSING_BIRTH_DATE';

    if (isUnknownRatherThanRefused) {
        return { isDisabled: false, reason: null };
    }

    return {
        isDisabled: true,
        reason: getLicenseEligibilityUnavailableReason(eligibility, options),
    };
};
