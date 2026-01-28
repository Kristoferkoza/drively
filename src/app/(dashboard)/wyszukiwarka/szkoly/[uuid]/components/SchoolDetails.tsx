import type { LicenseCategoryCode } from '@/lib/category';
import type { DrivingSchoolDetails } from '@/lib/school/schemas';

import { CoursePricingPreview } from './CoursePricingPreview';
import { EnrollCTA } from './EnrollCTA';
import { SchoolContactCard } from './SchoolContactCard';
import { SchoolHeaderCard } from './SchoolHeaderCard';
import { SchoolImage } from './SchoolImage';
import { SchoolInstructorsCard } from './SchoolInstructorsCard';
import { SchoolReviewsCard } from './SchoolReviewsCard';
import { SchoolVehiclesCard } from './SchoolVehiclesCard';

interface SchoolDetailsProps {
    school: DrivingSchoolDetails;
    selectedCategory: LicenseCategoryCode | null;
}

export const SchoolDetails = ({
    school,
    selectedCategory,
}: SchoolDetailsProps) => (
    <div className="mb-24 md:mb-0">
        {/* NOTE: "Full-bleed" wrapper — offsets the <main> horizontal padding so the hero image can span edge-to-edge within the content column. */}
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
                reviewCount={school.reviewCount}
                reviews={school.reviews}
            />

            <CoursePricingPreview course={school.courses[0]} />
        </div>

        <EnrollCTA
            schoolUuid={school.uuid}
            selectedCategory={selectedCategory}
        />
    </div>
);
