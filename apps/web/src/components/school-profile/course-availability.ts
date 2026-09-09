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

// `MISSING_BIRTH_DATE` is the backend's answer for anyone without a profile,
// which is every anonymous visitor, so reading it as unavailable would close a
// course they may take. Every other reason is a fact about the course itself.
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
