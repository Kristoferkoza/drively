import { Megaphone } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { AnnouncementsPreview } from '../lib/schemas';
import { sortPinnedThenNewest } from '../lib/utils';
import { AnnouncementsHeaderBadges } from './AnnouncementsHeaderBadges';
import { AnnouncementsList } from './AnnouncementsList';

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
            schoolUuid={schoolUuid}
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
