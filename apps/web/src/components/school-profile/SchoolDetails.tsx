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

/**
 * How loudly the profile offers to take a message rather than a booking.
 *
 * The rule is that the inquiry's prominence is inversely proportional to how
 * much there is to buy: it is the whole answer for a school with no courses,
 * and a footnote under the price list for one with courses.
 */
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

                {/*
                 * A school with nothing buyable has one action left, so the inquiry
                 * is it: full card, above everything else (L26-MKT-05). Without the
                 * form this route would be the one place a learner can read
                 * everything about a school and have no way to ask it anything,
                 * because the contact details left with the phone number.
                 */}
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

                {/*
                 * Below the price list on purpose. A school with courses to sell
                 * has a better first answer than "leave your number", and putting
                 * the two side by side made the cheaper path the obvious one: the
                 * inquiry costs four fields, the enrolment costs an account.
                 */}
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
