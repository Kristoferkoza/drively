import { notFound } from 'next/navigation';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { myCourseRoutes } from '@/lib/routes';

import { CourseHero } from '../components/CourseHero';
import { CourseTabs } from '../components/CourseTabs';
import { getMyCourse } from '../lib/api';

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

    const paymentStatus = course.payment?.status ?? 'MISSING';
    const title = course.courseLabel
        ? `Kurs kat. ${course.category} - ${course.courseLabel}`
        : `Kurs kat. ${course.category}`;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title={title}
                description="Szczegóły kursu, postęp i kontakt ze szkołą"
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            />

            <CourseHero course={course} paymentStatus={paymentStatus} />

            <CourseTabs
                baseHref={myCourseRoutes.details.format({ courseUuid: uuid })}
                chatUnreadCount={course.chatUnreadCount}
            >
                {children}
            </CourseTabs>
        </div>
    );
};

export default MyCourseDetailsLayout;
