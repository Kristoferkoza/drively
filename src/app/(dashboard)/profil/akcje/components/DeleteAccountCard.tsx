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

import { DELETE_ACCOUNT_CONFIRM_PHRASE } from '../lib/constants';
import { deleteAccountMock } from '../lib/mock-api';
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

            await deleteAccountMock(parsed.data);

            toast.success('Konto zostało usunięte');
            setOpen(false);
            reset();

            router.push('/');
            router.refresh();
        } finally {
            setPending(false);
        }
    };

    return (
        <Card className="border-destructive/30 shadow-sm">
            <CardHeader>
                <CardTitle className="text-destructive flex items-center gap-2 text-lg">
                    <Trash2 className="size-5" aria-hidden="true" />
                    Usunięcie konta
                </CardTitle>
                <CardDescription>
                    Trwale usuń swoje konto i wszystkie dane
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
                                Ta akcja jest nieodwracalna. Wszystkie Twoje
                                dane, postępy i historia zostaną trwale
                                usunięte. Nie będziesz mógł ich odzyskać.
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
                                Usuń konto na zawsze
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

                <p className="text-muted-foreground mt-2 text-xs">
                    Tej operacji nie można cofnąć.
                </p>
            </CardContent>
        </Card>
    );
};
