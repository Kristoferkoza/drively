import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { SchoolAvailabilityCard } from '../(school-availability)/components/SchoolAvailabilityCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';
import type { SchoolMembership } from '../../lib/schemas';

export const SchoolDetailsCards = ({
    schoolDetails,
}: {
    schoolDetails: SchoolMembership;
}) => {
    const p = schoolDetails.permissions;

    const showUpcomingLessons = p.canTeachLessons || p.canViewStudents;
    const showVehicles = p.canTeachLessons || p.canEditSchoolSettings;
    const showStaff = p.canViewStaff || p.canApproveStaff;

    const showMyAvailability = p.canTeachLessons;
    const showSchoolAvailability = p.canViewStaff || p.canEditSchoolSettings;

    const showStudents = p.canViewStudents;
    const showFinances = p.canViewFinances;

    const hasRightCol = showVehicles || showStaff;
    const upcomingColSpan = hasRightCol ? 'xl:col-span-8' : 'xl:col-span-12';

    const availColSpan =
        showMyAvailability && showSchoolAvailability
            ? 'xl:col-span-6'
            : 'xl:col-span-12';

    return (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-12 xl:gap-6">
            {/* Primary / wide card */}
            {showUpcomingLessons && (
                <div className={`md:col-span-1 ${upcomingColSpan}`}>
                    <UpcomingLessonsCard schoolUuid={schoolDetails.uuid} />
                </div>
            )}

            {/* Right column */}
            {hasRightCol && (
                <div className="md:col-span-1 xl:col-span-4">
                    <div className="grid gap-4 md:gap-5">
                        {showVehicles && (
                            <VehiclesCard schoolUuid={schoolDetails.uuid} />
                        )}
                        {showStaff && (
                            <StaffCard schoolUuid={schoolDetails.uuid} />
                        )}
                    </div>
                </div>
            )}

            {/* Availability row */}
            {showMyAvailability && (
                <div className={`md:col-span-1 ${availColSpan}`}>
                    <MyAvailabilityCard schoolUuid={schoolDetails.uuid} />
                </div>
            )}
            {showSchoolAvailability && (
                <div className={`md:col-span-1 ${availColSpan}`}>
                    <SchoolAvailabilityCard schoolUuid={schoolDetails.uuid} />
                </div>
            )}

            {/* Students Card */}
            {showStudents && (
                <div className="bg-background min-h-35 rounded-xl border p-4 md:col-span-1 xl:col-span-6">
                    Students Card
                </div>
            )}

            {/* Finance Card */}
            {showFinances && (
                <div className="md:col-span-2 xl:col-span-12">
                    <div className="bg-background min-h-35 rounded-xl border p-4">
                        Finance Card
                    </div>
                </div>
            )}
        </section>
    );
};
