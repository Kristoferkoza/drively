import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { SchoolAvailabilityCard } from '../(school-availability)/components/SchoolAvailabilityCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';

export const SchoolDetailsCards = () => {
    return (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-12 xl:gap-6">
            {/* Primary / wide card */}
            <div className="md:col-span-2 xl:col-span-8">
                <UpcomingLessonsCard />
            </div>

            {/* Right column (stacked on xl) */}
            <div className="grid gap-4 md:gap-5 xl:col-span-4">
                {/* Students Card */}
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    Students Card
                </div>

                {/* Staff Card */}
                <StaffCard />
            </div>

            {/* Full-width row on xl (e.g. vehicles / alerts) */}
            <div className="md:col-span-2 xl:col-span-12">
                {/* Vehicle Card */}
                <div className="bg-background min-h-40 rounded-xl border p-4">
                    Vehicle Card
                </div>
            </div>
            <MyAvailabilityCard />
            <SchoolAvailabilityCard />
        </section>
    );
};
