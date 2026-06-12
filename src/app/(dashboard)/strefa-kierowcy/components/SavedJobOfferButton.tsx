'use client';

import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';

import { removeSavedJobOffer, saveJobOffer } from '../lib/actions';

interface SavedJobOfferButtonProps {
    postUuid: string;
    isSaved: boolean;
    className?: string;
}

interface SavedJobOfferSubmitButtonProps {
    isSaved: boolean;
    className?: string;
}

const SavedJobOfferSubmitButton = ({
    isSaved,
    className,
}: SavedJobOfferSubmitButtonProps) => {
    const { pending } = useFormStatus();
    const Icon = isSaved ? BookmarkCheck : Bookmark;

    return (
        <Button
            type="submit"
            variant={isSaved ? 'success' : 'outline'}
            size="sm"
            disabled={pending}
            className={className}
            aria-label={
                isSaved
                    ? 'Usuń ofertę z zapisanych'
                    : 'Zapisz ofertę na później'
            }
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {pending ? 'Zapisywanie...' : isSaved ? 'Zapisana' : 'Zapisz'}
        </Button>
    );
};

export const SavedJobOfferButton = ({
    postUuid,
    isSaved,
    className,
}: SavedJobOfferButtonProps) => {
    const action = isSaved
        ? removeSavedJobOffer.bind(null, postUuid)
        : saveJobOffer.bind(null, postUuid);

    return (
        <form action={action}>
            <SavedJobOfferSubmitButton
                isSaved={isSaved}
                className={className}
            />
        </form>
    );
};
