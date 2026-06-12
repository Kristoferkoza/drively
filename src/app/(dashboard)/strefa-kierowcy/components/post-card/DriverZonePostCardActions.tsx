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
}

export const DriverZonePostCardActions = ({
    post,
    detailsHref,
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

        {post.kind === 'EDUCATIONAL_MATERIAL' && (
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

        {post.kind === 'JOB_OFFER' && (
            <SavedJobOfferButton
                postUuid={post.uuid}
                isSaved={post.isSaved}
                className="w-full sm:w-auto"
            />
        )}
    </div>
);
