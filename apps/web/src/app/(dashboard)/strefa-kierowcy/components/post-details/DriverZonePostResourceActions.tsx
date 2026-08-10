import { ArrowUpRight, Mail, Phone } from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
import { DriverZoneMaterialCheckoutButton } from '../DriverZoneMaterialCheckoutButton';
import { SavedMaterialButton } from '../SavedMaterialButton';
import { DriverZoneResourceActionLink } from './DriverZoneResourceActionLink';

interface DriverZonePostResourceActionsProps {
    post: DriverZonePost;
    /** See DriverZonePostCardActions: false on the public tree (L26-DZ-04). */
    showPersonalActions?: boolean;
}

export const DriverZonePostResourceActions = ({
    post,
    showPersonalActions = true,
}: DriverZonePostResourceActionsProps) => {
    const phoneHref = post.contactPhone.replace(/\s+/g, '');

    return (
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            {showPersonalActions && post.kind === 'EDUCATIONAL_MATERIAL' && (
                <>
                    <SavedMaterialButton
                        postUuid={post.uuid}
                        isSaved={post.isSaved}
                        className="w-full sm:w-auto"
                    />
                    <CompletedMaterialButton
                        postUuid={post.uuid}
                        isCompleted={post.isCompleted}
                        className="w-full sm:w-auto"
                    />
                </>
            )}

            {showPersonalActions && post.requiresPayment && (
                <DriverZoneMaterialCheckoutButton
                    postUuid={post.uuid}
                    hasAccess={post.hasAccess}
                    className="w-full sm:w-auto"
                />
            )}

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

            {/*
             * Straight to the source, not through a counting redirect.
             *
             * This is the one external link a Driver Zone post still offers: a
             * legal update names the journal it came from, and the feature
             * documentation promises it. The redirect endpoint that used to
             * wrap it served five targets and had no route in the web app, so
             * every one of them answered 404. Four targets left with external
             * materials and the job board; wrapping the survivor in an endpoint
             * would be machinery for one link, and nobody asked how many people
             * click through to the journal.
             */}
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
