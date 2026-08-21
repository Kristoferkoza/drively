import Link from 'next/link';

import { ArrowUpRight, Mail, Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { getCurrentUserOptional } from '@/server/auth/user';

import type { DriverZonePost } from '../../lib/schemas';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
import { DriverZoneMaterialCheckoutButton } from '../DriverZoneMaterialCheckoutButton';
import { SavedMaterialButton } from '../SavedMaterialButton';
import { DriverZoneResourceActionLink } from './DriverZoneResourceActionLink';

interface DriverZonePostResourceActionsProps {
    post: DriverZonePost;
    /** Where to come back to after signing in. */
    detailsHref: string;
}

/** See DriverZonePostCardActions: the session is read here, not passed in. */
export const DriverZonePostResourceActions = async ({
    post,
    detailsHref,
}: DriverZonePostResourceActionsProps) => {
    const viewer = await getCurrentUserOptional();
    const phoneHref = post.contactPhone.replace(/\s+/g, '');

    return (
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            {viewer && post.kind === 'EDUCATIONAL_MATERIAL' && (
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

            {viewer && post.requiresPayment && (
                <DriverZoneMaterialCheckoutButton
                    postUuid={post.uuid}
                    hasAccess={post.hasAccess}
                    priceAmount={post.priceAmount}
                    priceCurrency={post.priceCurrency}
                    className="w-full sm:w-auto"
                />
            )}

            {!viewer &&
                (post.kind === 'EDUCATIONAL_MATERIAL' ||
                    post.requiresPayment) && (
                    <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="w-full sm:w-auto"
                    >
                        <Link
                            href={createNextPathHref('/logowanie', detailsHref)}
                        >
                            {post.requiresPayment
                                ? 'Zaloguj się, aby kupić'
                                : 'Zaloguj się, aby zapisać'}
                        </Link>
                    </Button>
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
