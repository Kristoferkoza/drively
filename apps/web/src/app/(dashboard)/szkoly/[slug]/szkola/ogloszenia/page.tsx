import { Heading } from '@/components/Heading';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AnnouncementCreateDialog } from './components/AnnouncementCreateDialog';
import { AnnouncementsDialogsController } from './components/AnnouncementsDialogsController';
import { getSchoolAnnouncements } from './lib/api';

export const metadata = privatePageMetadata(
    'Ogłoszenia szkoły',
    'Publikuj i przeglądaj komunikaty ważne dla kursantów oraz zespołu szkoły.',
);
const AnnouncementsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails, canManageAnnouncements }, announcements] =
        await Promise.all([
            getSchoolAccessOrNotFound(slug),
            getSchoolAnnouncements(slug),
        ]);

    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(schoolDetails)}
        >
            <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <Heading level={2}>Ogłoszenia</Heading>
                        <p className="text-muted-foreground text-sm">
                            Publikuj komunikaty dla kursantów i pracowników
                            szkoły.
                        </p>
                    </div>

                    {canManageAnnouncements && (
                        <AnnouncementCreateDialog schoolSlug={slug} />
                    )}
                </div>

                <AnnouncementsDialogsController
                    schoolSlug={slug}
                    announcements={announcements}
                    canManageAnnouncements={canManageAnnouncements}
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default AnnouncementsPage;
