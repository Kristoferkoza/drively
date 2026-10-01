import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes';
import { getCurrentUserOptional } from '@/server/auth/user';

import type { DriverZonePost } from '../lib/schemas';
import { CompletedMaterialButton } from './CompletedMaterialButton';
import { SavedMaterialButton } from './SavedMaterialButton';

interface DriverZoneMaterialProgressActionsProps {
    post: DriverZonePost;
    /** Where to come back to after signing in. */
    detailsHref: string;
}

// Reads the session itself instead of taking a flag: the flag came in false from
// every public call site, so the material could be saved nowhere while two panel
// pages invited exactly that.
export const DriverZoneMaterialProgressActions = async ({
    post,
    detailsHref,
}: DriverZoneMaterialProgressActionsProps) => {
    if (post.kind !== 'EDUCATIONAL_MATERIAL') {
        return null;
    }

    const viewer = await getCurrentUserOptional();

    if (!viewer) {
        return (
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
        );
    }

    return (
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
    );
};
