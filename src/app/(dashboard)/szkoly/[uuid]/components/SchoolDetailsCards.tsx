import { AnnouncementsCard } from '../(announcement)/components/AnnouncementsCard';
import { ExamsCard } from '../(exams)/components/ExamsCard';
import { FinancesCard } from '../(finances)/components/FinancesCard';
import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { PricingCard } from '../(pricing)/components/PricingCard';
import { ReportsCard } from '../(reports)/components/ReportsCard';
import { ReviewsCard } from '../(reviews)/components/ReviewsCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { StudentsCard } from '../(students)/components/StudentsCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';
import type { SchoolDashboardData } from '../lib/dashboard-schemas';
import type { SchoolDetails } from '../lib/schemas';

export const SchoolDetailsCards = ({
    schoolDetails,
    dashboard,
}: {
    schoolDetails: SchoolDetails;
    dashboard: SchoolDashboardData;
}) => {
    const p = schoolDetails.permissions;

    const showUpcomingLessons =
        p.canTeachLessons || p.canViewLessons || p.canManageLessons;

    const showVehicles = p.canViewVehicles || p.canManageVehicles;

    const showStaff =
        p.canViewStaff || p.canManageStaff || p.canManageStaffPermissions;

    const showStudents = p.canViewStudents || p.canManageStudents;

    const showDocuments =
        p.canViewDocuments ||
        p.canManageDocuments ||
        p.canViewStudents ||
        p.canManageStudents;

    const showExams =
        p.canViewExams ||
        p.canManageExams ||
        p.canViewStudents ||
        p.canManageStudents;

    const showFinances = p.canViewFinances || p.canManageFinances;

    const showCoursesAndPricing =
        p.canViewPricing || p.canManagePricing || p.canManageCourseCatalog;

    const showReviewsAndPassRate = p.canViewReviews || p.canManageReviews;

    const showReports = p.canViewReports || p.canExportReports;

    return (
        <section className="flex flex-col gap-4 md:gap-5">
            <AnnouncementsCard
                schoolUuid={schoolDetails.uuid}
                data={dashboard.announcements}
            />

            {showUpcomingLessons && (
                <UpcomingLessonsCard
                    schoolUuid={schoolDetails.uuid}
                    lessons={dashboard.upcomingLessons}
                />
            )}

            {showStaff && (
                <StaffCard
                    schoolUuid={schoolDetails.uuid}
                    stats={dashboard.staff}
                />
            )}

            <MyAvailabilityCard
                schoolUuid={schoolDetails.uuid}
                availability={dashboard.myAvailability}
            />

            <SchoolInfoCard
                schoolDetails={schoolDetails}
                availability={dashboard.schoolAvailability}
            />

            {showStudents && (
                <StudentsCard
                    schoolUuid={schoolDetails.uuid}
                    stats={dashboard.students}
                />
            )}

            {showVehicles && (
                <VehiclesCard
                    schoolUuid={schoolDetails.uuid}
                    stats={dashboard.vehicles}
                />
            )}

            {showReviewsAndPassRate && (
                <ReviewsCard
                    schoolUuid={schoolDetails.uuid}
                    stats={dashboard.reviews}
                />
            )}

            {showCoursesAndPricing && (
                <PricingCard schoolUuid={schoolDetails.uuid} />
            )}

            {showExams && <ExamsCard schoolUuid={schoolDetails.uuid} />}

            {(showDocuments || showReports) && (
                <ReportsCard schoolUuid={schoolDetails.uuid} />
            )}

            {showFinances && (
                <FinancesCard
                    schoolUuid={schoolDetails.uuid}
                    income={dashboard.finances}
                />
            )}
        </section>
    );
};
