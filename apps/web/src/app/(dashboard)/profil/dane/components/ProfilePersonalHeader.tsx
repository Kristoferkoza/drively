'use client';

import { Check, Pencil, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    CardAction,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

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
    <CardHeader>
        <CardTitle id={titleId}>Dane osobowe</CardTitle>
        <CardDescription>
            Twoje podstawowe informacje kontaktowe
        </CardDescription>

        <CardAction>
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
        </CardAction>
    </CardHeader>
);
