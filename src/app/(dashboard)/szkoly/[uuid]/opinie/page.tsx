import { Star } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';

export default async function ReviewsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canViewReviews = true;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Opinie i zdawalność"
                icon={Star}
                iconColor="yellow"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <WorkInProgress />
        </div>
    );
}
