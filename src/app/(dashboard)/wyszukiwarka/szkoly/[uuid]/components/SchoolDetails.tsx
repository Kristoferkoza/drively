import type { Category } from '@/lib/category';
import type { DrivingSchoolDetails } from '@/lib/school/schemas';

import { pickCourse } from '../lib/utils';
import { CoursePricingPreview } from './CoursePricingPreview';
import { EnrollCTA } from './EnrollCTA';
import { SchoolContactCard } from './SchoolContactCard';
import { SchoolHeaderCard } from './SchoolHeaderCard';
import { SchoolImage } from './SchoolImage';
import { SchoolInstructorsCard } from './SchoolInstructorsCard';
import { SchoolReviewsCard } from './SchoolReviewsCard';
import { SchoolVehiclesCard } from './SchoolVehiclesCard';

export const SchoolDetails = ({
    school,
    selectedCategory,
}: {
    school: DrivingSchoolDetails;
    selectedCategory: Category | null;
}) => {
    const course = pickCourse(school.courses, selectedCategory);

    return (
        <div className="pb-24">
            <SchoolImage schoolName={school.name} imageUrl={school.imageUrl} />

            <div className="relative z-10 mx-auto -mt-12 max-w-4xl space-y-6 p-4">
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

                <CoursePricingPreview course={course} />
            </div>

            <EnrollCTA
                schoolUuid={school.uuid}
                selectedCategory={selectedCategory}
            />
        </div>
    );
};
