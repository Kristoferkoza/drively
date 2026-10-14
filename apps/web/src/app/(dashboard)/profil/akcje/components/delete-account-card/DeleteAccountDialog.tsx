import type { RefObject, SubmitEventHandler } from 'react';

import { Trash2 } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogFooter,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { DELETE_ACCOUNT_CONFIRM_PHRASE } from '../../lib/constants';
import type {
    DeleteAccountFormInput,
    DeleteAccountPayload,
} from '../../lib/schemas';
import { DeleteAccountWarning } from './DeleteAccountWarning';

interface DeleteAccountDialogProps {
    canSubmit: boolean;
    form: UseFormReturn<DeleteAccountFormInput, unknown, DeleteAccountPayload>;
    formRef: RefObject<HTMLFormElement | null>;
    hasPassword: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: SubmitEventHandler<HTMLFormElement>;
    open: boolean;
    pending: boolean;
}

export const DeleteAccountDialog = ({
    canSubmit,
    form,
    formRef,
    hasPassword,
    onOpenChange,
    onSubmit,
    open,
    pending,
}: DeleteAccountDialogProps) => (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogTrigger asChild>
            <Button
                variant="destructive-outline"
                icon={Trash2}
                className="w-full gap-2 sm:w-auto"
            >
                Usuń konto
            </Button>
        </AlertDialogTrigger>

        <AlertDialogContent>
            <DeleteAccountWarning />

            <Form {...form}>
                <form
                    ref={formRef}
                    method="post"
                    onSubmit={onSubmit}
                    className="space-y-4 py-4"
                    aria-label="Formularz usunięcia konta"
                    noValidate
                >
                    <InputFormField
                        control={form.control}
                        name="confirmation"
                        label={
                            <>
                                Wpisz <b>{DELETE_ACCOUNT_CONFIRM_PHRASE}</b> aby
                                potwierdzić
                            </>
                        }
                        placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
                        disabled={pending}
                        autoComplete="off"
                    />

                    {hasPassword && (
                        <InputFormField
                            control={form.control}
                            name="currentPassword"
                            label="Obecne hasło"
                            inputComponent={PasswordInput}
                            disabled={pending}
                            autoComplete="current-password"
                            description="Podaj obecne hasło, aby potwierdzić."
                        />
                    )}

                    <AlertDialogFooter>
                        <AlertDialogCancel
                            type="button"
                            className="w-full sm:w-auto"
                            disabled={pending}
                        >
                            Anuluj
                        </AlertDialogCancel>

                        <Button
                            type="submit"
                            variant="destructive"
                            size="sm"
                            className="w-full sm:w-auto"
                            disabled={pending || !canSubmit}
                        >
                            {pending ? 'Usuwanie...' : 'Usuń konto'}
                        </Button>
                    </AlertDialogFooter>
                </form>
            </Form>
        </AlertDialogContent>
    </AlertDialog>
);
