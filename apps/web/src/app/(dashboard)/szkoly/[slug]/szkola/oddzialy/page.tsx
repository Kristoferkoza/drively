import { Heading } from '@/components/Heading';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { ReadOnlyNotice } from '../../shared/components/ReadOnlyNotice';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { getSettingsReadOnlyNotice } from '../../shared/lib/empty-states';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['settings:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const branches = await getSchoolBranches(slug);

    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <Heading level={2}>Oddziały</Heading>
                    <p className="text-muted-foreground text-sm">
                        Każda szkoła ma oddział główny. Kolejne dodajesz, gdy
                        pracujecie z więcej niż jednej lokalizacji.
                    </p>
                </div>

                <ReadOnlyNotice
                    notice={getSettingsReadOnlyNotice(
                        access.canEditSchoolSettings,
                    )}
                />

                <SchoolBranchList
                    schoolSlug={slug}
                    branches={branches}
                    canEdit={access.canEditSchoolSettings}
                />

                {access.canEditSchoolSettings && (
                    <SchoolBranchForm
                        schoolSlug={slug}
                        defaultCity={access.schoolDetails.city}
                    />
                )}
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolBranchesPage;
