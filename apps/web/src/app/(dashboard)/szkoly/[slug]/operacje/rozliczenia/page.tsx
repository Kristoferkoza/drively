import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessOperationTab } from '../../shared/lib/schoolAreaNavigation';
import { MyPendingLessonsCard } from '../components/MyPendingLessonsCard';

export const metadata = privatePageMetadata(
    'Operacje rozliczeniowe',
    'Śledź sprawy operacyjne związane z rozliczeniami kursów i jazd.',
);
const SchoolOperationsSettlementsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
    ]);

    if (!canAccessOperationTab(schoolDetails, 'lessonSettlements')) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="tab:operations:lesson-settlements"
            />
        );
    }
    if (!dashboard) notFound();

    return (
        <MyPendingLessonsCard
            marker
            schoolSlug={slug}
            lessons={dashboard.myPendingLessons}
        />
    );
};

export default SchoolOperationsSettlementsPage;
