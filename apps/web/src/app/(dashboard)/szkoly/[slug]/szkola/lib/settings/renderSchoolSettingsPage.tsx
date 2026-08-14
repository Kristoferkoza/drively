import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../lib/access';
import { SchoolAreaForbidden } from '../../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../../components/SchoolProfileAreaShell';
import { getSchoolSettings } from './api';
import type { SchoolSettings } from './schemas';

interface SchoolSettingsPageOptions {
    /** In-page heading, which is deliberately shorter than the metadata title. */
    title: string;
    description: string;
    render: (
        settings: SchoolSettings,
        context: { schoolSlug: string; canEdit: boolean },
    ) => ReactNode;
}

/**
 * The scaffold the four school settings pages share: the same capability, the
 * same settings fetch, the same shell and the same heading block. Only the
 * heading copy and the form differ, so only those are parameters.
 *
 * `export const metadata` stays in each page.tsx, because Next.js requires it
 * to be statically analysable and it cannot be returned from here.
 */
export const renderSchoolSettingsPage =
    ({ title, description, render }: SchoolSettingsPageOptions) =>
    async ({ params }: { params: Promise<{ slug: string }> }) => {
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
                        <h2 className="text-lg font-bold">{title}</h2>
                        <p className="text-muted-foreground text-sm">
                            {description}
                        </p>
                    </div>

                    {render(settings, {
                        schoolSlug: slug,
                        canEdit: access.canEditSchoolSettings,
                    })}
                </div>
            </SchoolProfileAreaShell>
        );
    };
