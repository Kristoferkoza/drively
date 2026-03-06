import { Megaphone } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import type { Announcement } from '../lib/schemas';
import { AnnouncementCreateDialog } from './AnnouncementCreateDialog';
import { AnnouncementsDialogsController } from './AnnouncementsDialogsController';

export const AnnouncementsView = ({
    schoolUuid,
    announcements,
    canManageAnnouncements,
}: {
    schoolUuid: string;
    announcements: Announcement[];
    canManageAnnouncements: boolean;
}) => {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Megaphone}
                title="Ogłoszenia"
                iconColor="red"
                backLinkHref={`/szkoly/${schoolUuid}`}
                backLinkText="Wróć do strony głównej"
            >
                {canManageAnnouncements && <AnnouncementCreateDialog />}
            </DashboardHeader>

            <AnnouncementsDialogsController
                announcements={announcements}
                canManageAnnouncements={canManageAnnouncements}
            />
        </div>
    );
};
