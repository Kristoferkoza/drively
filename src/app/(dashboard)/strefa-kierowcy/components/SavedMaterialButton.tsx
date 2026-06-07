'use client';

import { useFormStatus } from 'react-dom';

import { Bookmark, BookmarkCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { removeSavedMaterial, saveMaterial } from '../lib/actions';

interface SavedMaterialButtonProps {
    postUuid: string;
    isSaved: boolean;
}

interface SavedMaterialSubmitButtonProps {
    isSaved: boolean;
}

const SavedMaterialSubmitButton = ({
    isSaved,
}: SavedMaterialSubmitButtonProps) => {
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
                    ? 'Usuń materiał z Mojej listy'
                    : 'Zapisz materiał na później'
            }
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {pending
                ? 'Zapisywanie...'
                : isSaved
                  ? 'Zapisany'
                  : 'Zapisz'}
        </Button>
    );
};

export const SavedMaterialButton = ({
    postUuid,
    isSaved,
}: SavedMaterialButtonProps) => {
    const action = isSaved
        ? removeSavedMaterial.bind(null, postUuid)
        : saveMaterial.bind(null, postUuid);

    return (
        <form action={action}>
            <SavedMaterialSubmitButton isSaved={isSaved} />
        </form>
    );
};
