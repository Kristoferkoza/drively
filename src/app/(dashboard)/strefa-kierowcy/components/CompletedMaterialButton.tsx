'use client';

import { CheckCircle2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';

import { completeMaterial, removeCompletedMaterial } from '../lib/actions';

interface CompletedMaterialButtonProps {
    postUuid: string;
    isCompleted: boolean;
    className?: string;
}

interface CompletedMaterialSubmitButtonProps {
    isCompleted: boolean;
    className?: string;
}

const CompletedMaterialSubmitButton = ({
    isCompleted,
    className,
}: CompletedMaterialSubmitButtonProps) => {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            variant={isCompleted ? 'success' : 'outline'}
            size="sm"
            disabled={pending}
            className={className}
            aria-label={
                isCompleted
                    ? 'Usuń oznaczenie materiału jako przerobionego'
                    : 'Oznacz materiał jako przerobiony'
            }
        >
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            {pending
                ? 'Zapisywanie...'
                : isCompleted
                  ? 'Przerobione'
                  : 'Oznacz jako przerobione'}
        </Button>
    );
};

export const CompletedMaterialButton = ({
    postUuid,
    isCompleted,
    className,
}: CompletedMaterialButtonProps) => {
    const action = isCompleted
        ? removeCompletedMaterial.bind(null, postUuid)
        : completeMaterial.bind(null, postUuid);

    return (
        <form action={action}>
            <CompletedMaterialSubmitButton
                isCompleted={isCompleted}
                className={className}
            />
        </form>
    );
};
