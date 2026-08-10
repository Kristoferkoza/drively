import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolDataSettingsForm } from '../components/settings/SchoolDataSettingsForm';
import { getSchoolSettings } from '../lib/settings/api';

export const metadata = privatePageMetadata(
    'Dane szkoły',
    'Aktualizuj podstawowe dane szkoły jazdy widoczne w panelu i ofercie.',
);
const SchoolDataPage = async ({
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
    const settings = await getSchoolSettings(slug);
    if (!settings) notFound();

    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Dane szkoły</h2>
                    <p className="text-muted-foreground text-sm">
                        Edytuj podstawowe dane publicznego profilu szkoły,
                        adres, kontakt i widoczność oferty.
                    </p>
                </div>

                <SchoolDataSettingsForm
                    schoolSlug={slug}
                    settings={settings.data}
                    canEdit={access.canEditSchoolSettings}
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolDataPage;
