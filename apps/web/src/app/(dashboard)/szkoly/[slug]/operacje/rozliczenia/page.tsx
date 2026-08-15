import { privatePageMetadata } from '@/lib/seo/metadata';

import { MyPendingLessonsCard } from '../components/MyPendingLessonsCard';
import { renderOperationsTabPage } from '../lib/renderOperationsTabPage';

export const metadata = privatePageMetadata(
    'Operacje rozliczeniowe',
    'Śledź sprawy operacyjne związane z rozliczeniami kursów i jazd.',
);

export default renderOperationsTabPage({
    tab: 'lessonSettlements',
    denied: 'tab:operations:lesson-settlements',
    render: (dashboard, schoolSlug) => (
        <MyPendingLessonsCard
            marker
            schoolSlug={schoolSlug}
            lessons={dashboard.myPendingLessons}
        />
    ),
});
