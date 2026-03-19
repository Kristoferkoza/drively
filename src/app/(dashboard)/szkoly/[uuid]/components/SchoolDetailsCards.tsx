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

    const showAnnouncements =
        p.canViewAnnouncements || p.canManageAnnouncements;

    const showUpcomingLessons =
        p.canTeachLessons || p.canViewLessons || p.canManageLessons;

    const showVehicles = p.canViewVehicles || p.canManageVehicles;

    const showStaff =
        p.canViewStaff || p.canManageStaff || p.canManageStaffPermissions;

    const showMyAvailability =
        p.canManageOwnAvailability || p.canManageAllAvailability;

    const showStudents =
        p.canViewStudents ||
        p.canManageStudents ||
        p.canManageStudentEnrollments ||
        p.canViewStudentDocuments ||
        p.canManageStudentDocuments;

    const showFinances = p.canViewFinances || p.canManageFinances;

    const showCoursesAndPricing =
        p.canViewPricing || p.canManagePricing || p.canManageCourseCatalog;

    const showReviewsAndPassRate = p.canViewReviews || p.canManageReviews;

    const showReports = p.canViewReports || p.canExportReports;

    return (
        <section className="flex flex-col gap-4 md:gap-5">
            {showAnnouncements && (
                <AnnouncementsCard
                    schoolUuid={schoolDetails.uuid}
                    data={mockAnnouncementsPreview}
                />
            )}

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
