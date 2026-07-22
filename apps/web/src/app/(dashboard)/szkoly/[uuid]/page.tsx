import { notFound } from 'next/navigation';

import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolMemberships } from '../lib/api';
import { SchoolAreaGrid } from './_shared/components/SchoolAreaGrid';
import { SchoolSwitcher } from './components/SchoolSwitcher';
import { getSchoolAccessOrNotFound } from './lib/access';
import { getSchoolDashboard } from './lib/api';

export const metadata = privatePageMetadata(
    'Centrum szkoły',
    'Przejdź do najważniejszych obszarów zarządzania wybraną szkołą jazdy.',
);
const SchoolDetailsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard, memberships] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
        getSchoolMemberships(),
    ]);

    if (!dashboard) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Building2}
                title="Centrum szkoły"
                // The switcher already carries the school name, so repeating it
                // in the description would print it twice side by side.
                description={
                    memberships.length > 1
                        ? undefined
                        : schoolDetails.schoolName
                }
            >
                <SchoolSwitcher
                    memberships={memberships}
                    activeSchoolUuid={uuid}
                />
            </DashboardHeader>

            <SchoolAreaGrid
                schoolDetails={schoolDetails}
                dashboard={dashboard}
            />
        </div>
    );
};

export default SchoolDetailsPage;
