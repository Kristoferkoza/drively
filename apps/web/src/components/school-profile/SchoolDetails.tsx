import type { DrivingSchoolDetails } from '@/components/school-profile/schemas';
import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';

import type { LicenseCategoryCode } from '@/lib/category';
import { FunnelStep } from '@/lib/funnel/FunnelStep';

import { CoursePricingSection } from './CoursePricingSection';
import { SchoolHeaderCard } from './SchoolHeaderCard';
import { SchoolImage } from './SchoolImage';
import { SchoolLocationCard } from './SchoolLocationCard';
import { SchoolReviewsCard } from './SchoolReviewsCard';
import { SchoolStandaloneServicesCard } from './SchoolStandaloneServicesCard';
import { SchoolVehiclesCard } from './SchoolVehiclesCard';
import { SchoolInquiryCard } from './inquiry/SchoolInquiryCard';

interface SchoolDetailsProps {
    school: DrivingSchoolDetails;
    capabilities: SchoolSearchCapabilities;
    selectedCategory: LicenseCategoryCode | null;
    selectedCourseMode: string | null;
}

/** The inquiry's prominence is inversely proportional to how much there is to buy. */
export const SchoolDetails = ({
    school,
    capabilities,
    selectedCategory,
    selectedCourseMode,
}: SchoolDetailsProps) => {
    const canInquire = school.categories.length > 0;
    const hasBuyableCourses = school.courses.length > 0;

    return (
        <>
            <FunnelStep
                event="SCHOOL_OPENED"
                stepKey={school.uuid}
                schoolUuid={school.uuid}
                category={selectedCategory ?? undefined}
            />

            {/* NOTE: "Full-bleed" wrapper - offsets the <main> horizontal padding so the hero image can span edge-to-edge within the content column. */}
            <div className="-mx-4 -my-6 md:-mx-10 md:-my-10 lg:-mx-16">
                <SchoolImage
                    schoolName={school.name}
                    imageUrl={school.imageUrl}
                />
            </div>

            <div className="relative z-10 mx-auto -mt-16 max-w-4xl space-y-6 p-4">
                <SchoolHeaderCard
                    school={school}
                    selectedCategory={selectedCategory}
                />

                <SchoolLocationCard school={school} />

                {/* With nothing to buy the inquiry is the one action left, so it comes first, full width:
                    without it a learner could read everything about the school and ask it nothing. */}
                {canInquire && !hasBuyableCourses && (
                    <SchoolInquiryCard
                        schoolUuid={school.uuid}
                        schoolName={school.name}
                        categories={school.categories}
                    />
                )}

                <SchoolVehiclesCard vehicles={school.vehicles} />

                <SchoolReviewsCard
                    schoolUuid={school.uuid}
                    capabilities={capabilities}
                    reviewCount={school.reviewCount}
                    reviews={school.reviews}
                    selectedCategory={selectedCategory}
                />

                <CoursePricingSection
                    courses={school.courses}
                    school={school}
                    capabilities={capabilities}
                    schoolUuid={school.uuid}
                    categories={school.categories}
                    selectedCategory={selectedCategory}
                    selectedCourseMode={selectedCourseMode}
                />

                <SchoolStandaloneServicesCard
                    services={school.standaloneServices}
                />

                {/* Below the price list on purpose: side by side, four fields beat an account and the
                    cheaper path became the obvious one. */}
                {canInquire && hasBuyableCourses && (
                    <SchoolInquiryCard
                        schoolUuid={school.uuid}
                        schoolName={school.name}
                        categories={school.categories}
                    />
                )}
            </div>
        </>
    );
};
