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

// `MISSING_BIRTH_DATE` is the answer the backend gives for anyone without a
// profile, which includes every anonymous visitor on the public catalogue.
// Reading it there as unavailable told a stranger that a course they may take
// is closed, and pointed them at a profile field they have no account to fill.
// Every other reason blocks on both surfaces: it is a fact about the course.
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
