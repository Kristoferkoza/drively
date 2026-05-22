import { notFound } from 'next/navigation';
import { Megaphone } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getWorkSchoolDetails } from '../lib/api';
import { AnnouncementCreateDialog } from './components/AnnouncementCreateDialog';
import { AnnouncementsDialogsController } from './components/AnnouncementsDialogsController';
import { getSchoolAnnouncements } from './lib/service';

export default async function AnnouncementsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [schoolDetails, announcements] = await Promise.all([
        getWorkSchoolDetails(uuid),
        getSchoolAnnouncements(uuid),
    ]);

    if (!schoolDetails) notFound();

    const canManageAnnouncements =
        schoolDetails.permissions.canManageAnnouncements;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Megaphone}
                title="Ogłoszenia"
                iconColor="red"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            >
                {canManageAnnouncements && (
                    <AnnouncementCreateDialog schoolUuid={uuid} />
                )}
            </DashboardHeader>

            <AnnouncementsDialogsController
                schoolUuid={uuid}
                announcements={announcements}
                canManageAnnouncements={canManageAnnouncements}
            />
        </div>
    );
}
