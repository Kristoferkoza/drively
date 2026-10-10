import { privatePageMetadata } from '@/lib/seo/metadata';

import { FirstLessonPlanningCard } from '../components/FirstLessonPlanningCard';
import { renderOperationsTabPage } from '../lib/render-operations-tab-page';

export const metadata = privatePageMetadata(
    'Pierwsza jazda',
    'Koordynuj pierwsze jazdy kursantów i dbaj o płynny start praktyki.',
);

export default renderOperationsTabPage({
    tab: 'firstLesson',
    denied: 'tab:operations:first-lesson',
    render: (dashboard, schoolSlug) => (
        <FirstLessonPlanningCard
            marker
            schoolSlug={schoolSlug}
            students={dashboard.studentsWithoutFirstLesson}
            totalCount={dashboard.studentsWithoutFirstLessonCount}
        />
    ),
});
