import { ArrowUpRight, Mail, Phone } from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZonePostExternalActionLabel } from '../../lib/utils';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
import { DriverZoneContentReportDialog } from '../DriverZoneContentReportDialog';
import { DriverZoneMaterialCheckoutButton } from '../DriverZoneMaterialCheckoutButton';
import { SavedJobOfferButton } from '../SavedJobOfferButton';
import { SavedMaterialButton } from '../SavedMaterialButton';
import { DriverZoneResourceActionLink } from './DriverZoneResourceActionLink';
import { getDriverZoneCtaRedirectHref } from './helpers';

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

            {showPersonalActions && post.kind === 'JOB_OFFER' && (
                <SavedJobOfferButton
                    postUuid={post.uuid}
                    isSaved={post.isSaved}
                    className="w-full sm:w-auto"
                />
            )}

            {post.externalUrl && (
                <DriverZoneResourceActionLink
                    href={getDriverZoneCtaRedirectHref(post.uuid, 'external')}
                    label={getDriverZonePostExternalActionLabel(post)}
                    icon={ArrowUpRight}
                    variant="default"
                    isExternal
                />
            )}

            {showPersonalActions && post.requiresPayment && (
                <DriverZoneMaterialCheckoutButton
                    postUuid={post.uuid}
                    hasAccess={post.hasAccess}
                    className="w-full sm:w-auto"
                />
            )}

            {post.purchaseUrl && !post.requiresPayment && (
                <DriverZoneResourceActionLink
                    href={getDriverZoneCtaRedirectHref(post.uuid, 'purchase')}
                    label="Zobacz ofertę zakupu"
                    icon={ArrowUpRight}
                    isExternal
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

            {showPersonalActions && (
                <DriverZoneContentReportDialog
                    postUuid={post.uuid}
                    kind={post.kind}
                    isReportedByMe={post.isReportedByMe}
                    className="w-full sm:w-auto"
                />
            )}

            {post.sourceUrl && (
                <DriverZoneResourceActionLink
                    href={getDriverZoneCtaRedirectHref(post.uuid, 'source')}
                    label="Zobacz źródło"
                    icon={ArrowUpRight}
                    isExternal
                />
            )}
        </div>
    );
};
