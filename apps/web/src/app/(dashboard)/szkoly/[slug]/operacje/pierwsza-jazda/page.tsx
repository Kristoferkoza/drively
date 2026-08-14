import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessOperationTab } from '../../shared/lib/schoolAreaNavigation';
import { FirstLessonPlanningCard } from '../components/FirstLessonPlanningCard';

export const metadata = privatePageMetadata(
    'Pierwsza jazda',
    'Koordynuj pierwsze jazdy kursantów i dbaj o płynny start praktyki.',
);
const SchoolOperationsFirstLessonPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
    ]);

    if (!canAccessOperationTab(schoolDetails, 'firstLesson')) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="tab:operations:first-lesson"
            />
        );
    }
    if (!dashboard) notFound();

    return (
        <FirstLessonPlanningCard
            marker
            schoolSlug={slug}
            students={dashboard.studentsWithoutFirstLesson}
        />
    );
};

export default SchoolOperationsFirstLessonPage;
