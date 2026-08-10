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
    <header className="flex items-start justify-between gap-4 max-md:mb-2">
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
                icon={Pencil}
                onClick={onBeginEdit}
                disabled={disabled}
            >
                Edytuj
            </Button>
        ) : (
            <div className="flex flex-col gap-2 md:flex-row">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={X}
                    onClick={onCancelEdit}
                    disabled={disabled}
                >
                    Anuluj
                </Button>
                <Button
                    type="submit"
                    form={formId}
                    size="sm"
                    icon={Check}
                    disabled={disabled}
                >
                    Zapisz
                </Button>
            </div>
        )}
    </header>
);
