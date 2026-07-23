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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['settings:view'],
    });
    const branches = await getSchoolBranches(slug);

    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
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
                    schoolSlug={slug}
                    branches={branches}
                    canEdit={access.canEditSchoolSettings}
                />

                {access.canEditSchoolSettings && (
                    <SchoolBranchForm schoolSlug={slug} />
                )}
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolBranchesPage;
