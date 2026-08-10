import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { SchoolMediaSettingsSection } from '../components/settings/SchoolMediaSettingsSection';
import { getSchoolSettings } from '../lib/settings/api';

export const metadata = privatePageMetadata(
    'Logo i zdjęcia szkoły',
    'Zmień logo i zdjęcie w tle, którymi szkoła przedstawia się w wyszukiwarce.',
);

const SchoolMediaPage = async ({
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
                    <h2 className="text-lg font-bold">Logo i zdjęcia</h2>
                    <p className="text-muted-foreground text-sm">
                        Obrazy, którymi szkoła przedstawia się w wyszukiwarce i
                        na swoim profilu. Zmiana jest widoczna publicznie od
                        razu po zapisaniu.
                    </p>
                </div>

                <SchoolMediaSettingsSection
                    schoolSlug={slug}
                    settings={settings.data}
                    canEdit={access.canEditSchoolSettings}
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolMediaPage;
