import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { getCurrentUserOptional } from '@/server/auth/user';

import type { DriverZonePost } from '../../lib/schemas';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
import { SavedMaterialButton } from '../SavedMaterialButton';

interface DriverZonePostCardActionsProps {
    post: DriverZonePost;
    detailsHref: string;
}

/**
 * Saving and marking as done, or the way to a place where they work.
 *
 * The component reads the session itself instead of taking a flag, because the
 * flag was passed as false from every public call site and turned the buttons
 * off there: the material could be saved nowhere, while two panel pages invited
 * the learner to do exactly that. A guest now gets one honest link back to this
 * material after signing in, rather than a missing control.
 */
export const DriverZonePostCardActions = async ({
    post,
    detailsHref,
}: DriverZonePostCardActionsProps) => {
    const viewer = await getCurrentUserOptional();
    const isMaterial = post.kind === 'EDUCATIONAL_MATERIAL';

    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_form]:w-full sm:[&_form]:w-auto">
            <Button
                asChild
                variant="outline"
                size="sm"
                icon={ArrowRight}
                iconPosition="end"
                className="w-full sm:w-auto"
            >
                <Link href={detailsHref}>Czytaj więcej</Link>
            </Button>

            {isMaterial && viewer && (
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

            {isMaterial && !viewer && (
                <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="w-full sm:w-auto"
                >
                    <Link href={createNextPathHref('/logowanie', detailsHref)}>
                        Zaloguj się, aby zapisać
                    </Link>
                </Button>
            )}
        </div>
    );
};
