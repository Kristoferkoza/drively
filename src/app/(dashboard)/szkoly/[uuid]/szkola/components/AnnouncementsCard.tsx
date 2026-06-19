import { Megaphone } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { AnnouncementsPreview } from '../ogloszenia/lib/preview-schemas';
import { sortPinnedThenNewest } from '../ogloszenia/lib/preview-utils';
import { AnnouncementsHeaderBadges } from './announcements-card/AnnouncementsHeaderBadges';
import { AnnouncementsList } from './announcements-card/AnnouncementsList';

export const AnnouncementsCard = ({
    schoolUuid,
    data,
}: {
    schoolUuid: string;
    data: AnnouncementsPreview;
}) => {
    const itemsSorted = [...data.items].sort(sortPinnedThenNewest);

    const visibleCount = 3;
    const visible = itemsSorted.slice(0, visibleCount);
    const moreCount = Math.max(0, itemsSorted.length - visible.length);

    return (
        <DashboardCardWrapper
            title="Ogłoszenia"
            href={schoolRoutes.announcements.format({ schoolUuid })}
            icon={Megaphone}
            iconColor="red"
            contentClassName="px-4 pt-2"
            headerRight={<AnnouncementsHeaderBadges data={data} />}
        >
            <AnnouncementsList items={visible} moreCount={moreCount} />
        </DashboardCardWrapper>
    );
};
