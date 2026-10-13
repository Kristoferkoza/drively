import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { myCourseRoutes } from '@/lib/routes';

import { CourseHero } from '../components/CourseHero';
import { CourseOverviewOnly } from '../components/CourseOverviewOnly';
import { CourseTabs } from '../components/CourseTabs';
import { getMyCourse } from '../lib/api/courses';
import { formatCourseTitle } from '../lib/utils';

const MyCourseDetailsLayout = async ({
    params,
    children,
}: {
    params: Promise<{ uuid: string }>;
    children: React.ReactNode;
}) => {
    const { uuid } = await params;
    const course = await getMyCourse(uuid);
    if (!course) notFound();

    const overviewHref = myCourseRoutes.details.format({ courseUuid: uuid });
    // The label is the offer's name, often "Kurs kat. B" itself, so the title does not lead with "Kurs".
    const title = formatCourseTitle(course);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={title}
                description="Szczegóły kursu, postęp i kontakt ze szkołą"
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            />

            {/* On a phone the card with progress filled the first screen of every tab. */}
            <CourseOverviewOnly overviewHref={overviewHref}>
                <CourseHero course={course} />
            </CourseOverviewOnly>

            <CourseTabs
                baseHref={overviewHref}
                chatUnreadCount={course.chatUnreadCount}
            >
                {children}
            </CourseTabs>
        </div>
    );
};

export default MyCourseDetailsLayout;
