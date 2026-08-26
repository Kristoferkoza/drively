import { BookOpenCheck, TimerReset } from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardMaterialMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardMaterialMeta = ({
    post,
}: DriverZonePostCardMaterialMetaProps) => {
    if (post.kind !== 'EDUCATIONAL_MATERIAL') return null;

    return (
        <>
            {post.materialTypeLabel && (
                <DriverZonePostCardMetaItem icon={BookOpenCheck}>
                    {post.materialTypeLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.estimatedLearningMinutes && (
                <DriverZonePostCardMetaItem icon={TimerReset}>
                    {post.estimatedLearningMinutes} min
                </DriverZonePostCardMetaItem>
            )}
        </>
    );
};
