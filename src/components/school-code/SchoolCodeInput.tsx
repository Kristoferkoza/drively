'use client';

import { useEffect } from 'react';

import { KeyRound, Send } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { requestJoinSchoolAction, schoolCodeSchema } from '@/lib/school-code';

const normalizeSchoolCode = (value: string) =>
    value
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 10);

const formatSchoolCode = (value: string) => {
    const normalized = normalizeSchoolCode(value);
    return normalized.match(/.{1,2}/g)?.join(' ') ?? '';
};

export const SchoolCodeInput = () => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: requestJoinSchoolAction,
            schema: schoolCodeSchema,
            defaultFormValues: {
                code: '',
            },
        });

    const {
        control,
        reset,
        formState: { errors, isValid },
    } = form;

    useEffect(() => {
        if (state.success) {
            toast.success('Prośba o dołączenie do szkoły została wysłana');
            reset();
        }
    }, [state.success, reset]);

    return (
        <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="bg-card border-border space-y-3 rounded-2xl border p-5"
        >
            <div className="flex items-center gap-2">
                <div className="bg-primary/10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                    <KeyRound className="text-primary size-4 shrink-0" />
                </div>

                <div>
                    <h2 className="text-foreground font-bold">
                        Dołącz do szkoły
                    </h2>
                    <p className="text-muted-foreground text-xs">
                        Wpisz 10-znakowy kod otrzymany od szkoły
                    </p>
                </div>
            </div>

            <div className="flex gap-2">
                <div className="flex-1">
                    <Controller
                        control={control}
                        name="code"
                        render={({ field }) => (
                            <Input
                                ref={field.ref}
                                name={field.name}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={(e) =>
                                    field.onChange(
                                        formatSchoolCode(e.target.value),
                                    )
                                }
                                placeholder="np. DC 94 F8 AS P3"
                                maxLength={14}
                                autoComplete="off"
                                className="text-center font-mono tracking-wider uppercase"
                                aria-invalid={!!errors.code}
                            />
                        )}
                    />
                </div>

                <Button
                    type="submit"
                    disabled={!isValid || pending}
                    size="default"
                    className="shrink-0 gap-1.5"
                >
                    <Send className="h-4 w-4" />
                    {pending ? 'Wysyłanie...' : 'Wyślij'}
                </Button>
            </div>

            {errors.code && (
                <p className="text-sm text-red-500">{errors.code.message}</p>
            )}

            {!state.success && state.message && (
                <p className="text-sm text-red-500">{state.message}</p>
            )}
        </form>
    );
};
