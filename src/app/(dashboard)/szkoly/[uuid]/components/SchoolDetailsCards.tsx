import { AnnouncementsCard } from '../(announcement)/components/AnnouncementsCard';
import { mockAnnouncementsPreview } from '../(announcement)/lib/mock';
import { FinancesCard } from '../(finances)/components/FinancesCard';
import { exampleMonthlyIncomeData } from '../(finances)/lib/mock';
import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { PricingCard } from '../(pricing)/components/PricingCard';
import { ReportsCard } from '../(reports)/components/ReportsCard';
import { ReviewsCard } from '../(reviews)/components/ReviewsCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { StudentsCard } from '../(students)/components/StudentsCard';
import { exampleStudentsCardStats } from '../(students)/lib/mock';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { mockWorkLessons } from '../(upcoming-lessons)/lib/mock';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';
import type { SchoolDetails } from '../lib/schemas';

export const SchoolDetailsCards = ({
    schoolDetails,
}: {
    schoolDetails: SchoolDetails;
}) => {
    const p = schoolDetails.permissions;

    const showUpcomingLessons = p.canTeachLessons || p.canViewStudents;
    const showVehicles = p.canTeachLessons || p.canEditSchoolSettings;
    const showStaff = p.canViewStaff || p.canApproveStaff;

    const showMyAvailability = p.canTeachLessons;

    const showStudents = p.canViewStudents;
    const showFinances = p.canViewFinances;

    const showCoursesAndPricing = p.canEditSchoolSettings;

    const showReviewsAndPassRate =
        p.canTeachLessons ||
        p.canViewStudents ||
        p.canApproveStaff ||
        p.canEditSchoolSettings;

    const showReports =
        p.canApproveStaff || p.canEditSchoolSettings || p.canViewFinances;

    return (
        <section className="flex flex-col gap-4 md:gap-5">
            <AnnouncementsCard
                schoolUuid={schoolDetails.uuid}
                data={mockAnnouncementsPreview}
            />

            {showUpcomingLessons && (
                <UpcomingLessonsCard
                    schoolUuid={schoolDetails.uuid}
                    lessons={mockWorkLessons}
                />
            )}

            {showStaff && <StaffCard schoolUuid={schoolDetails.uuid} />}

            {showMyAvailability && (
                <MyAvailabilityCard schoolUuid={schoolDetails.uuid} />
            )}

            <SchoolInfoCard schoolDetails={schoolDetails} />

            {showStudents && (
                <StudentsCard
                    schoolUuid={schoolDetails.uuid}
                    stats={exampleStudentsCardStats}
                />
            )}

            {showVehicles && <VehiclesCard schoolUuid={schoolDetails.uuid} />}

            {showReviewsAndPassRate && (
                <ReviewsCard schoolUuid={schoolDetails.uuid} />
            )}

            {showCoursesAndPricing && (
                <PricingCard schoolUuid={schoolDetails.uuid} />
            )}

            {showReports && <ReportsCard schoolUuid={schoolDetails.uuid} />}

            {showFinances && (
                <FinancesCard
                    schoolUuid={schoolDetails.uuid}
                    income={exampleMonthlyIncomeData}
                />
            )}
        </section>
    );
};
