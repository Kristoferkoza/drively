import { privatePageMetadata } from '@/lib/seo/metadata';

import { WaitingInstructorDashboardCard } from '../components/WaitingInstructorDashboardCard';
import { renderOperationsTabPage } from '../lib/render-operations-tab-page';

export const metadata = privatePageMetadata(
    'Kolejka operacyjna',
    'Priorytetyzuj sprawy wymagające obsługi przez zespół szkoły jazdy.',
);

export default renderOperationsTabPage({
    tab: 'queue',
    denied: 'tab:operations:queue',
    render: (dashboard, schoolSlug) => (
        <WaitingInstructorDashboardCard
            marker
            schoolSlug={schoolSlug}
            students={dashboard.studentsWaitingForInstructor}
            totalCount={dashboard.studentsWaitingForInstructorCount}
        />
    ),
});
