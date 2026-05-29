'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { AlertTriangle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { deleteAccountAction } from '../lib/actions';
import { DELETE_ACCOUNT_CONFIRM_PHRASE } from '../lib/constants';
import { deleteAccountSchema } from '../lib/schemas';

export const DeleteAccountCard = () => {
    const router = useRouter();

    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [confirmation, setConfirmation] = useState('');

    const reset = () => setConfirmation('');

    const handleDeleteAccount = async (e: React.MouseEvent) => {
        const parsed = deleteAccountSchema.safeParse({ confirmation });
        if (!parsed.success) {
            e.preventDefault();
            toast.error(parsed.error.issues[0]?.message ?? 'Niepoprawne dane');
            return;
        }

        try {
            setPending(true);

            await deleteAccountAction(parsed.data);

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

                        <div className="space-y-2 py-4">
                            <Label htmlFor="delete-confirmation">
                                Wpisz <b>{DELETE_ACCOUNT_CONFIRM_PHRASE}</b> aby
                                potwierdzić
                            </Label>

                            <Input
                                id="delete-confirmation"
                                placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
                                value={confirmation}
                                onChange={(e) =>
                                    setConfirmation(e.target.value)
                                }
                                disabled={pending}
                                autoComplete="off"
                            />
                        </div>

                        <AlertDialogFooter>
                            <AlertDialogCancel
                                className="w-full sm:w-auto"
                                disabled={pending}
                            >
                                Anuluj
                            </AlertDialogCancel>

                            <AlertDialogAction
                                onClick={handleDeleteAccount}
                                variant="destructive"
                                className="w-full sm:w-auto"
                                disabled={pending}
                            >
                                {pending
                                    ? 'Dezaktywowanie...'
                                    : 'Dezaktywuj konto'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

                <p className="text-muted-foreground mt-2 text-xs">
                    Po dezaktywacji nastąpi automatyczne wylogowanie.
                </p>
            </CardContent>
        </Card>
    );
};
