import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { SchoolAvailabilityCard } from '../(school-availability)/components/SchoolAvailabilityCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';

export const SchoolDetailsCards = () => {
    return (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-12 xl:gap-6">
            {/* Primary / wide card */}
            <div className="md:col-span-1 xl:col-span-8">
                <UpcomingLessonsCard schoolUuid="10" />
            </div>

            {/* Right column */}
            <div className="md:col-span-1 xl:col-span-4">
                <div className="grid gap-4 md:gap-5">
                    {/* Vehicle Card */}
                    <VehiclesCard schoolUuid="10" />

                    {/* Staff Card */}
                    <StaffCard schoolUuid="10" />
                </div>
            </div>

            {/* Availability row */}
            <div className="md:col-span-1 xl:col-span-6">
                <MyAvailabilityCard schoolUuid="10" />
            </div>
            <div className="md:col-span-1 xl:col-span-6">
                <SchoolAvailabilityCard schoolUuid="10" />
            </div>
            {/* Students Card */}
            <div className="bg-background min-h-35 rounded-xl border p-4">
                Students Card
            </div>

            {/* Full-width row */}
            <div className="md:col-span-2 xl:col-span-12">
                {/* Finance Card */}
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    Finance Card
                </div>
            </div>
        </section>
    );
};
