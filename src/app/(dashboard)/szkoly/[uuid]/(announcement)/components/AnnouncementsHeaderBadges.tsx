import { Badge } from '@/components/ui/badge';

import type { AnnouncementsPreview } from '../lib/schemas';

export const AnnouncementsHeaderBadges = ({
    data,
}: {
    data: AnnouncementsPreview;
}) => (
    <div className="flex items-center gap-2">
        <Badge>
            {data.totalCount} <span className="hidden sm:flex">ogłoszeń</span>
        </Badge>
        {data.pinnedCount > 0 && (
            <Badge variant="secondary">{data.pinnedCount} przypięte</Badge>
        )}
    </div>
);
