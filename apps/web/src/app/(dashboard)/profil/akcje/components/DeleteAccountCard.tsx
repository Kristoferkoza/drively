'use client';

import { useState } from 'react';

import { Trash2 } from 'lucide-react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { DeleteAccountDialog } from './delete-account-card/DeleteAccountDialog';
import { useDeleteAccountForm } from './delete-account-card/useDeleteAccountForm';

export const DeleteAccountCard = () => {
    const [open, setOpen] = useState(false);
    const { confirmation, form, handleDeleteAccount, pending, reset } =
        useDeleteAccountForm(() => setOpen(false));

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) reset();
    };

    return (
        <Card className="border-destructive/30 shadow-sm">
            <CardHeader>
                <CardTitle className="text-destructive flex items-center gap-2">
                    <Trash2 className="size-5 shrink-0" aria-hidden="true" />
                    Usunięcie konta
                </CardTitle>
                <CardDescription>
                    Dezaktywuj konto i zablokuj dostęp do aplikacji
                </CardDescription>
            </CardHeader>

            <CardContent>
                <DeleteAccountDialog
                    confirmation={confirmation}
                    form={form}
                    onOpenChange={handleOpenChange}
                    onSubmit={handleDeleteAccount}
                    open={open}
                    pending={pending}
                />

                <p className="text-muted-foreground mt-2 text-xs">
                    Po dezaktywacji nastąpi automatyczne wylogowanie.
                </p>
            </CardContent>
        </Card>
    );
};
