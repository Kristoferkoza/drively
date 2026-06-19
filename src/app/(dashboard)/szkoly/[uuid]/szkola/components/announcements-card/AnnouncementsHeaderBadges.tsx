import { Badge } from '@/components/ui/badge';

import type { AnnouncementsPreview } from '../../ogloszenia/lib/preview-schemas';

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
