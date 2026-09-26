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
import { useDeleteAccountForm } from './delete-account-card/use-delete-account-form';

export const DeleteAccountCard = ({
    hasPassword,
}: {
    hasPassword: boolean;
}) => {
    const [open, setOpen] = useState(false);
    const { canSubmit, form, formRef, handleDeleteAccount, pending, reset } =
        useDeleteAccountForm(hasPassword, () => setOpen(false));

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) reset();
    };

    return (
        <Card className="border-destructive/30">
            <CardHeader>
                <CardTitle className="text-danger-text flex items-center gap-2">
                    <Trash2 className="size-5 shrink-0" aria-hidden="true" />
                    Usunięcie konta
                </CardTitle>
                <CardDescription>
                    Usuń swoje dane i zablokuj dostęp do aplikacji
                </CardDescription>
            </CardHeader>

            <CardContent>
                <DeleteAccountDialog
                    canSubmit={canSubmit}
                    form={form}
                    hasPassword={hasPassword}
                    formRef={formRef}
                    onOpenChange={handleOpenChange}
                    onSubmit={handleDeleteAccount}
                    open={open}
                    pending={pending}
                />

                <p className="text-muted-foreground mt-2 text-xs">
                    Po usunięciu nastąpi automatyczne wylogowanie.
                </p>
            </CardContent>
        </Card>
    );
};
