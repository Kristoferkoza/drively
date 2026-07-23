import type { ReactNode } from 'react';

import { Star } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import { SchoolQualityTabs } from '../../_shared/components/SchoolAreaTabs';

interface ReviewsAreaShellProps {
    schoolSlug: string;
    policy: SchoolPolicy;
    children: ReactNode;
}

export const ReviewsAreaShell = ({
    schoolSlug,
    policy,
    children,
}: ReviewsAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Opinie i jakość"
            description="Opinie kursantów, sprawy do obsługi i zdawalność szkoły"
            icon={Star}
            iconColor="yellow"
            backLinkHref={schoolRoutes.dashboard.format({ schoolSlug })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolQualityTabs schoolSlug={schoolSlug} policy={policy}>
            {children}
        </SchoolQualityTabs>
    </div>
);
