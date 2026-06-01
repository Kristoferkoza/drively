'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { InputFormField } from '@/components/form-fields';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { deleteAccountAction } from '../lib/actions';
import { DELETE_ACCOUNT_CONFIRM_PHRASE } from '../lib/constants';
import {
    deleteAccountSchema,
    type DeleteAccountFormInput,
    type DeleteAccountPayload,
} from '../lib/schemas';

export const DeleteAccountCard = () => {
    const router = useRouter();

    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);

    const form = useForm<DeleteAccountFormInput, unknown, DeleteAccountPayload>(
        {
            resolver: zodResolver(deleteAccountSchema),
            defaultValues: { confirmation: '' },
        },
    );

    const confirmation = useWatch({
        control: form.control,
        name: 'confirmation',
    });

    const reset = () => form.reset({ confirmation: '' });

    const handleDeleteAccount = form.handleSubmit(async (payload) => {
        try {
            setPending(true);

            await deleteAccountAction(payload);

            toast.success('Konto zostało dezaktywowane');
            setOpen(false);
            reset();

            router.replace('/logowanie');
            router.refresh();
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error('Nie udało się dezaktywować konta');
            }
        } finally {
            setPending(false);
        }
    });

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
                <AlertDialog
                    open={open}
                    onOpenChange={(v) => {
                        setOpen(v);
                        if (!v) reset();
                    }}
                >
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" className="gap-2">
                            <Trash2
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Usuń konto
                        </Button>
                    </AlertDialogTrigger>

                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                <AlertTriangle
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                Czy na pewno chcesz usunąć konto?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                Konto zostanie dezaktywowane i nie będzie można
                                używać go do logowania. Dane pozostają w
                                systemie do czasu wdrożenia osobnego procesu
                                trwałego usuwania.
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        <Form {...form}>
                            <form
                                onSubmit={handleDeleteAccount}
                                className="space-y-4 py-4"
                                aria-label="Formularz dezaktywacji konta"
                                noValidate
                            >
                                <InputFormField
                                    control={form.control}
                                    name="confirmation"
                                    label={
                                        <>
                                            Wpisz{' '}
                                            <b>
                                                {DELETE_ACCOUNT_CONFIRM_PHRASE}
                                            </b>{' '}
                                            aby potwierdzić
                                        </>
                                    }
                                    placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
                                    disabled={pending}
                                    autoComplete="off"
                                />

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
                                        disabled={
                                            pending ||
                                            confirmation !==
                                                DELETE_ACCOUNT_CONFIRM_PHRASE
                                        }
                                    >
                                        {pending
                                            ? 'Dezaktywowanie...'
                                            : 'Dezaktywuj konto'}
                                    </Button>
                                </AlertDialogFooter>
                            </form>
                        </Form>
                    </AlertDialogContent>
                </AlertDialog>

                <p className="text-muted-foreground mt-2 text-xs">
                    Po dezaktywacji nastąpi automatyczne wylogowanie.
                </p>
            </CardContent>
        </Card>
    );
};
