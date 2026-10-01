import { ArrowUpRight, Mail, Phone } from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZoneMaterialProgressActions } from '../DriverZoneMaterialProgressActions';
import { DriverZoneResourceActionLink } from './DriverZoneResourceActionLink';

interface DriverZonePostResourceActionsProps {
    post: DriverZonePost;
    /** Where to come back to after signing in. */
    detailsHref: string;
}

export const DriverZonePostResourceActions = ({
    post,
    detailsHref,
}: DriverZonePostResourceActionsProps) => {
    const phoneHref = post.contactPhone.replace(/\s+/g, '');

    return (
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            <DriverZoneMaterialProgressActions
                post={post}
                detailsHref={detailsHref}
            />

            {post.contactEmail && (
                <DriverZoneResourceActionLink
                    href={`mailto:${post.contactEmail}`}
                    label="Napisz e-mail"
                    icon={Mail}
                />
            )}

            {post.contactPhone && (
                <DriverZoneResourceActionLink
                    href={`tel:${phoneHref}`}
                    label="Zadzwoń"
                    icon={Phone}
                />
            )}

            {/* Straight to the source, not through a counting redirect, which has no web route. */}
            {post.sourceUrl && (
                <DriverZoneResourceActionLink
                    href={post.sourceUrl}
                    label="Zobacz źródło"
                    icon={ArrowUpRight}
                    isExternal
                />
            )}
        </div>
    );
};
