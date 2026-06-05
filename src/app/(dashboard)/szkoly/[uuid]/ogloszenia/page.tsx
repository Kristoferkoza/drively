import { Megaphone } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { AnnouncementCreateDialog } from './components/AnnouncementCreateDialog';
import { AnnouncementsDialogsController } from './components/AnnouncementsDialogsController';
import { getSchoolAnnouncements } from './lib/api';

export default async function AnnouncementsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [{ canManageAnnouncements }, announcements] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolAnnouncements(uuid),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Megaphone}
                title="Ogłoszenia"
                iconColor="red"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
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
