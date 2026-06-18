import { canAccessSchoolSection } from '@/lib/work-permissions';

import { AnnouncementsCard } from '../(announcement)/components/AnnouncementsCard';
import { ExamsCard } from '../(exams)/components/ExamsCard';
import { FinancesCard } from '../(finances)/components/FinancesCard';
import { FirstLessonPlanningCard } from '../(first-lesson-planning)/components/FirstLessonPlanningCard';
import { PendingInstructorProposalsCard } from '../(instructor-proposals)/components/PendingInstructorProposalsCard';
import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { MyPendingLessonsCard } from '../(my-pending-lessons)/components/MyPendingLessonsCard';
import { MyStudentsCard } from '../(my-students)/components/MyStudentsCard';
import { MyTodayLessonsCard } from '../(my-today-lessons)/components/MyTodayLessonsCard';
import { PassRateCard } from '../(pass-rate)/components/PassRateCard';
import { PricingCard } from '../(pricing)/components/PricingCard';
import { ReportsCard } from '../(reports)/components/ReportsCard';
import { ReviewsCard } from '../(reviews)/components/ReviewsCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { StudentsCard } from '../(students)/components/StudentsCard';
import { TomorrowLessonsCard } from '../(tomorrow-lessons)/components/TomorrowLessonsCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';
import { WaitingInstructorDashboardCard } from '../(waiting-instructor)/components/WaitingInstructorDashboardCard';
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

    const showUpcomingLessons = canAccessSchoolSection(p, 'lessons');
    const showInstructorTodayLessons = p.canTeachLessons;
    const showVehicles = canAccessSchoolSection(p, 'vehicles');
    const showStaff = canAccessSchoolSection(p, 'staff');
    const showStudents = canAccessSchoolSection(p, 'students');
    const showDocuments = canAccessSchoolSection(p, 'documents');
    const showExams = canAccessSchoolSection(p, 'exams');
    const showFinances = canAccessSchoolSection(p, 'finances');
    const showCoursesAndPricing = canAccessSchoolSection(p, 'pricing');
    const showReviews = canAccessSchoolSection(p, 'reviews');
    const showReports = canAccessSchoolSection(p, 'reports');
    const showFirstLessonPlanning =
        showStudents &&
        showUpcomingLessons &&
        (p.canManageLessons || p.canManageStudents);
    const showWaitingInstructorQueue = showStudents && p.canManageStudents;
    const showPendingInstructorProposals = showStudents && p.canManageStudents;

    return (
        <section className="flex flex-col gap-4 md:gap-5">
            <AnnouncementsCard
                schoolUuid={schoolDetails.uuid}
                data={dashboard.announcements}
            />

            {showInstructorTodayLessons && (
                <>
                    <MyTodayLessonsCard
                        schoolUuid={schoolDetails.uuid}
                        lessons={dashboard.myTodayLessons}
                    />
                    <MyPendingLessonsCard
                        schoolUuid={schoolDetails.uuid}
                        lessons={dashboard.myPendingLessons}
                    />
                    <MyStudentsCard
                        schoolUuid={schoolDetails.uuid}
                        students={dashboard.myStudents}
                    />
                </>
            )}

            {showWaitingInstructorQueue && (
                <WaitingInstructorDashboardCard
                    schoolUuid={schoolDetails.uuid}
                    students={dashboard.studentsWaitingForInstructor}
                />
            )}

            {showFirstLessonPlanning && (
                <FirstLessonPlanningCard
                    schoolUuid={schoolDetails.uuid}
                    students={dashboard.studentsWithoutFirstLesson}
                />
            )}

            {showPendingInstructorProposals && (
                <PendingInstructorProposalsCard
                    schoolUuid={schoolDetails.uuid}
                    proposals={dashboard.pendingInstructorProposals}
                />
            )}

            {showUpcomingLessons && (
                <TomorrowLessonsCard
                    schoolUuid={schoolDetails.uuid}
                    lessons={dashboard.tomorrowLessons}
                />
            )}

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

            {showReviews && (
                <div className="grid gap-4 xl:grid-cols-2">
                    <ReviewsCard
                        schoolUuid={schoolDetails.uuid}
                        stats={dashboard.reviews}
                    />
                    <PassRateCard
                        schoolUuid={schoolDetails.uuid}
                        stats={dashboard.reviews}
                    />
                </div>
            )}

            {showCoursesAndPricing && (
                <PricingCard
                    schoolUuid={schoolDetails.uuid}
                    stats={dashboard.pricing}
                />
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
