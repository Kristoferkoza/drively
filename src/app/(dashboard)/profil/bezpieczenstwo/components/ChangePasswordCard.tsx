'use client';

import { useState } from 'react';

import { Lock } from 'lucide-react';
import { toast } from 'sonner';

import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';

import {
    ChangePasswordError,
    changePasswordAction,
} from '../lib/actions';
import { changePasswordSchema, type ChangePassword } from '../lib/schemas';

const defaultFormValues: ChangePassword = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
};

export const ChangePasswordCard = () => {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [form, setForm] = useState<ChangePassword>(defaultFormValues);

    const submit = async () => {
        const parsed = changePasswordSchema.safeParse(form);
        if (!parsed.success) {
            const first = parsed.error.issues[0];
            toast.error(first?.message ?? 'Niepoprawne dane');
            return;
        }

        try {
            setPending(true);
            await changePasswordAction(parsed.data);
            toast.success('Hasło zostało zmienione');
            setForm(defaultFormValues);
            setOpen(false);
        } catch (error) {
            if (error instanceof ChangePasswordError) {
                toast.error(error.message);
            } else {
                toast.error('Nie udało się zmienić hasła');
            }
        } finally {
            setPending(false);
        }
    };

    return (
        <Card className="border-border shadow-sm">
            <CardHeader>
                <CardTitle>Zmiana hasła</CardTitle>
                <CardDescription>
                    Regularnie zmieniaj hasło dla bezpieczeństwa
                </CardDescription>
            </CardHeader>

            <CardContent>
                {!open ? (
                    <Button variant="outline" onClick={() => setOpen(true)}>
                        <Lock className="size-4 shrink-0" aria-hidden="true" />
                        Zmień hasło
                    </Button>
                ) : (
                    <div className="space-y-2">
                        <div className="space-y-2">
                            <Label htmlFor="currentPassword">
                                Obecne hasło
                            </Label>
                            <PasswordInput
                                id="currentPassword"
                                value={form.currentPassword}
                                onChange={(e) =>
                                    setForm((s) => ({
                                        ...s,
                                        currentPassword: e.target.value,
                                    }))
                                }
                                disabled={pending}
                                autoComplete="current-password"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="newPassword">Nowe hasło</Label>
                            <PasswordInput
                                id="newPassword"
                                value={form.newPassword}
                                onChange={(e) =>
                                    setForm((s) => ({
                                        ...s,
                                        newPassword: e.target.value,
                                    }))
                                }
                                disabled={pending}
                                autoComplete="new-password"
                            />
                            <p className="text-muted-foreground text-xs">
                                Minimum 10 znaków
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword">
                                Potwierdź nowe hasło
                            </Label>
                            <PasswordInput
                                id="confirmPassword"
                                value={form.confirmPassword}
                                onChange={(e) =>
                                    setForm((s) => ({
                                        ...s,
                                        confirmPassword: e.target.value,
                                    }))
                                }
                                disabled={pending}
                                autoComplete="new-password"
                            />
                        </div>

                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-2">
                            <Button
                                variant="ghost"
                                onClick={() => {
                                    setOpen(false);
                                    setForm(defaultFormValues);
                                }}
                                disabled={pending}
                                className="w-full sm:w-auto"
                            >
                                Anuluj
                            </Button>

                            <Button
                                onClick={submit}
                                disabled={pending}
                                className="w-full sm:w-auto"
                            >
                                Zapisz nowe hasło
                            </Button>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
