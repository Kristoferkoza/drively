'use client';

import { useEffect } from 'react';

import { KeyRound, Send } from 'lucide-react';
import { toast } from 'sonner';

import { BgIcon } from '@/components/BgIcon';
import { InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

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

    useEffect(() => {
        if (!state.success) return;

        toast.success(state.message, {
            description: state.description,
        });

        form.reset({
            code: '',
        });
    }, [state.success, state.message, state.description, form]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="bg-card border-border space-y-4 rounded-2xl border p-5"
                aria-label="Formularz dołączenia do szkoły"
                noValidate
            >
                <div className="flex gap-3">
                    <BgIcon icon={KeyRound} color="purple" />

                    <div>
                        <h2 className="font-bold">Dołącz do szkoły</h2>
                        <p className="text-muted-foreground text-xs">
                            Wpisz 10-znakowy kod otrzymany od szkoły
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                    <div className="flex-[999_1_14rem]">
                        <InputFormField
                            control={form.control}
                            name="code"
                            label="Kod szkoły"
                            placeholder="np. DC 94 F8 AS P3"
                            autoComplete="off"
                            maxLength={14}
                            className="gap-2"
                            inputClassName="text-center font-mono tracking-wider uppercase"
                            formatValue={formatSchoolCode}
                        />
                    </div>

                    <Button
                        type="submit"
                        disabled={pending || !form.formState.isValid}
                        className="flex-[1_0_auto]"
                    >
                        <Send className="size-4 shrink-0" />
                        {pending ? 'Wysyłanie...' : 'Wyślij'}
                    </Button>
                </div>
            </form>
        </Form>
    );
};
