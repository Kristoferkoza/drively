import { Clock } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { getSchoolAccessOrNotFound } from '../lib/access';

export default async function AvailabilityPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, {
        requireAny: ['canTeachLessons', 'canManageAvailability'],
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Moja dostępność"
                icon={Clock}
                iconColor="green"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />
        </div>
    );
}
