import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { DriverZonePost } from '../../lib/schemas';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
import { SavedJobOfferButton } from '../SavedJobOfferButton';
import { SavedMaterialButton } from '../SavedMaterialButton';

interface DriverZonePostCardActionsProps {
    post: DriverZonePost;
    detailsHref: string;
    /**
     * Whether saving and marking as done belong on this card (L26-DZ-04).
     *
     * False on the public tree, where nobody is signed in: a button whose only
     * possible answer is "sign in first" is not an action, it is a wall with a
     * label on it. Reading the article is what a guest came for and it stays.
     */
    showPersonalActions?: boolean;
}

export const DriverZonePostCardActions = ({
    post,
    detailsHref,
    showPersonalActions = true,
}: DriverZonePostCardActionsProps) => (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_form]:w-full sm:[&_form]:w-auto">
        <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
        >
            <Link href={detailsHref}>
                Czytaj więcej
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
        </Button>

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
    </div>
);
