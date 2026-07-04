import { Banknote, Briefcase, MapPin, UserRound } from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardJobMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardJobMeta = ({
    post,
}: DriverZonePostCardJobMetaProps) => {
    if (post.kind !== 'JOB_OFFER') return null;

    const contractType = post.jobContractTypeLabel || post.jobContractType;

    return (
        <>
            <DriverZonePostCardMetaItem icon={UserRound}>
                {post.organizationName || post.authorName}
            </DriverZonePostCardMetaItem>

            {post.city && (
                <DriverZonePostCardMetaItem icon={MapPin}>
                    {post.city}
                </DriverZonePostCardMetaItem>
            )}

            {post.jobSalary && (
                <DriverZonePostCardMetaItem icon={Banknote}>
                    {post.jobSalary}
                </DriverZonePostCardMetaItem>
            )}

            {contractType && (
                <DriverZonePostCardMetaItem icon={Briefcase}>
                    {contractType}
                </DriverZonePostCardMetaItem>
            )}
        </>
    );
};
