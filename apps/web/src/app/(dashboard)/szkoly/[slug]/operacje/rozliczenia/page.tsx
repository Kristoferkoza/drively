import { privatePageMetadata } from '@/lib/seo/metadata';

import { confirmsOnlyOwnLessons } from '../../shared/lib/school-area-navigation-access';
import { MyPendingLessonsCard } from '../components/MyPendingLessonsCard';
import { renderOperationsTabPage } from '../lib/render-operations-tab-page';

export const metadata = privatePageMetadata(
    'Jazdy do potwierdzenia',
    'Jazdy z poprzednich dni do oznaczenia jako odbyte albo nieobecność kursanta.',
);

export default renderOperationsTabPage({
    tab: 'lessonSettlements',
    denied: 'tab:operations:lesson-settlements',
    render: (dashboard, schoolSlug, policy) => (
        <MyPendingLessonsCard
            marker
            ownOnly={confirmsOnlyOwnLessons(policy)}
            schoolSlug={schoolSlug}
            lessons={dashboard.pendingLessons}
            totalCount={dashboard.pendingLessonsCount}
        />
    ),
});
