import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolOrganizationSettingsForm } from '../components/settings/SchoolOrganizationSettingsForm';
import { getSchoolSettings } from '../lib/settings/api';

export const metadata = privatePageMetadata(
    'Organizacja szkoły',
    'Konfiguruj strukturę, ustawienia organizacyjne i zasady działania szkoły.',
);
const SchoolOrganizationPage = async ({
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
                    <h2 className="text-lg font-bold">Organizacja</h2>
                    <p className="text-muted-foreground text-sm">
                        Uzupełnij dane rejestrowe i organizacyjne potrzebne do
                        prowadzenia szkoły w Drively.
                    </p>
                </div>

                <SchoolOrganizationSettingsForm
                    schoolSlug={slug}
                    organization={settings.organization}
                    canEdit={access.canEditSchoolSettings}
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolOrganizationPage;
