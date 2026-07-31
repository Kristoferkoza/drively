import type { LicenseCategoryCode } from '@/lib/category';
import { FunnelStep } from '@/lib/funnel/FunnelStep';

import type { DrivingSchoolDetails } from '../lib/schemas';
import { CoursePricingSection } from './CoursePricingSection';
import { SchoolContactCard } from './SchoolContactCard';
import { SchoolHeaderCard } from './SchoolHeaderCard';
import { SchoolImage } from './SchoolImage';
import { SchoolInstructorsCard } from './SchoolInstructorsCard';
import { SchoolReviewsCard } from './SchoolReviewsCard';
import { SchoolStandaloneServicesCard } from './SchoolStandaloneServicesCard';
import { SchoolVehiclesCard } from './SchoolVehiclesCard';

interface SchoolDetailsProps {
    school: DrivingSchoolDetails;
    selectedCategory: LicenseCategoryCode | null;
    selectedCourseMode: string | null;
}

export const SchoolDetails = ({
    school,
    selectedCategory,
    selectedCourseMode,
}: SchoolDetailsProps) => (
    <>
        <FunnelStep
            event="SCHOOL_OPENED"
            stepKey={school.uuid}
            schoolUuid={school.uuid}
            category={selectedCategory ?? undefined}
        />

        {/* NOTE: "Full-bleed" wrapper - offsets the <main> horizontal padding so the hero image can span edge-to-edge within the content column. */}
        <div className="-mx-4 -my-6 md:-mx-10 md:-my-10 lg:-mx-16">
            <SchoolImage schoolName={school.name} imageUrl={school.imageUrl} />
        </div>

        <div className="relative z-10 mx-auto -mt-16 max-w-4xl space-y-6 p-4">
            <SchoolHeaderCard
                school={school}
                selectedCategory={selectedCategory}
            />

            <SchoolContactCard school={school} />

            <SchoolInstructorsCard instructors={school.instructors} />

            <SchoolVehiclesCard vehicles={school.vehicles} />

            <SchoolReviewsCard
                schoolUuid={school.uuid}
                reviewCount={school.reviewCount}
                reviews={school.reviews}
                selectedCategory={selectedCategory}
            />

            <CoursePricingSection
                courses={school.courses}
                categories={school.categories}
                selectedCategory={selectedCategory}
                selectedCourseMode={selectedCourseMode}
            />

            <SchoolStandaloneServicesCard
                services={school.standaloneServices}
            />
        </div>
    </>
);
