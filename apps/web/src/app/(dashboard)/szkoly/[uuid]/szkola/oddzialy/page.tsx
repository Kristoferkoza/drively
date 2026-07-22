import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolBranchForm } from '../components/branches/SchoolBranchForm';
import { SchoolBranchList } from '../components/branches/SchoolBranchList';
import { getSchoolBranches } from '../lib/branches/api';

export const metadata = privatePageMetadata(
    'Oddziały szkoły',
    'Zarządzaj lokalizacjami szkoły jazdy i zasięgiem pracy zespołu.',
);

const SchoolBranchesPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['settings:view'],
    });
    const branches = await getSchoolBranches(uuid);

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Oddziały</h2>
                    <p className="text-muted-foreground text-sm">
                        Każda szkoła ma oddział główny. Kolejne dodajesz, gdy
                        pracujecie z więcej niż jednej lokalizacji.
                    </p>
                </div>

                <SchoolBranchList
                    schoolUuid={uuid}
                    branches={branches}
                    canEdit={access.canEditSchoolSettings}
                />

                {access.canEditSchoolSettings && (
                    <SchoolBranchForm schoolUuid={uuid} />
                )}
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolBranchesPage;
