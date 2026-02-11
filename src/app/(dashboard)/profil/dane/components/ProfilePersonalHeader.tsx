'use client';

import { Check, Pencil, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ProfilePersonalHeaderProps {
    titleId: string;
    formId: string;

    isEditing: boolean;
    disabled?: boolean;

    onBeginEdit: () => void;
    onCancelEdit: () => void;
}

export const ProfilePersonalHeader = ({
    titleId,
    formId,
    isEditing,
    disabled = false,
    onBeginEdit,
    onCancelEdit,
}: ProfilePersonalHeaderProps) => (
    <header className="flex items-start justify-between gap-4">
        <div>
            <h2 id={titleId} className="text-lg leading-tight font-bold">
                Dane osobowe
            </h2>
            <p className="text-muted-foreground text-sm">
                Twoje podstawowe informacje kontaktowe
            </p>
        </div>

        {!isEditing ? (
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBeginEdit}
                disabled={disabled}
                className="gap-2"
            >
                <Pencil className="size-4 shrink-0" aria-hidden="true" />
                Edytuj
            </Button>
        ) : (
            <div className="flex gap-2">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onCancelEdit}
                    disabled={disabled}
                    className="gap-2"
                >
                    <X className="size-4 shrink-0" aria-hidden="true" />
                    Anuluj
                </Button>
                <Button
                    type="submit"
                    form={formId}
                    size="sm"
                    disabled={disabled}
                    className="gap-2"
                >
                    <Check className="size-4 shrink-0" aria-hidden="true" />
                    Zapisz
                </Button>
            </div>
        )}
    </header>
);
