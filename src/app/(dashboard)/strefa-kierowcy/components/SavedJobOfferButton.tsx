'use client';

import { useFormStatus } from 'react-dom';

import { Bookmark, BookmarkCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { removeSavedJobOffer, saveJobOffer } from '../lib/actions';

interface SavedJobOfferButtonProps {
    postUuid: string;
    isSaved: boolean;
}

interface SavedJobOfferSubmitButtonProps {
    isSaved: boolean;
}

const SavedJobOfferSubmitButton = ({
    isSaved,
}: SavedJobOfferSubmitButtonProps) => {
    const { pending } = useFormStatus();
    const Icon = isSaved ? BookmarkCheck : Bookmark;

    return (
        <Button
            type="submit"
            variant={isSaved ? 'success' : 'outline'}
            size="sm"
            disabled={pending}
            aria-label={
                isSaved
                    ? 'Usuń ofertę z zapisanych'
                    : 'Zapisz ofertę na później'
            }
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {pending
                ? 'Zapisywanie...'
                : isSaved
                  ? 'Zapisana'
                  : 'Zapisz'}
        </Button>
    );
};

export const SavedJobOfferButton = ({
    postUuid,
    isSaved,
}: SavedJobOfferButtonProps) => {
    const action = isSaved
        ? removeSavedJobOffer.bind(null, postUuid)
        : saveJobOffer.bind(null, postUuid);

    return (
        <form action={action}>
            <SavedJobOfferSubmitButton isSaved={isSaved} />
        </form>
    );
};
