'use client';

import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';

import {
    removeSavedMaterial,
    saveMaterial,
} from '../lib/actions/material-interactions';

interface SavedMaterialButtonProps {
    postUuid: string;
    isSaved: boolean;
    className?: string;
}

interface SavedMaterialSubmitButtonProps {
    isSaved: boolean;
    className?: string;
}

const SavedMaterialSubmitButton = ({
    isSaved,
    className,
}: SavedMaterialSubmitButtonProps) => {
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
                    ? 'Usuń materiał z Mojej listy'
                    : 'Zapisz materiał na później'
            }
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {pending ? 'Zapisywanie...' : isSaved ? 'Zapisany' : 'Zapisz'}
        </Button>
    );
};

export const SavedMaterialButton = ({
    postUuid,
    isSaved,
    className,
}: SavedMaterialButtonProps) => {
    const action = isSaved
        ? removeSavedMaterial.bind(null, postUuid)
        : saveMaterial.bind(null, postUuid);

    return (
        <form action={action}>
            <SavedMaterialSubmitButton
                isSaved={isSaved}
                className={className}
            />
        </form>
    );
};
