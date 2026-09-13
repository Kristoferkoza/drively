import Link from 'next/link';

import { ArrowUpRight, Mail, Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes';
import { getCurrentUserOptional } from '@/server/auth/user';

import type { DriverZonePost } from '../../lib/schemas';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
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

            {!viewer && post.kind === 'EDUCATIONAL_MATERIAL' && (
                <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="w-full sm:w-auto"
                >
                    <Link
                        href={createNextPathHref(
                            authRoutes.login.format(),
                            detailsHref,
                        )}
                    >
                        Zaloguj się, aby zapisać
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
             * Straight to the source, not through a counting redirect. This is
             * the one external link a post still offers and the feature
             * documentation promises it. The redirect endpoint that used to
             * wrap it had no route in the web app, so it answered 404, and
             * wrapping the survivor would be machinery for one link.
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
