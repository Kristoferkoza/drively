'use client';

import { REGEXP_ONLY_DIGITS_AND_CHARS } from 'input-otp';
import { KeyRound, Send } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { requestJoinSchoolAction, schoolCodeSchema } from '@/lib/school-code';

// Kod szkoly to 10 znakow alfanumerycznych - dzielimy na 5 par dla czytelnosci.
const SCHOOL_CODE_GROUPS = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
];

export const SchoolCodeInput = () => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: requestJoinSchoolAction,
            schema: schoolCodeSchema,
            defaultFormValues: {
                code: '',
            },
        });

    useFormStateToast(state, {
        showErrorToast: false,
        onSuccess: () => {
            form.reset({
                code: '',
            });
        },
    });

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
                    <BgIcon icon={KeyRound} color="navy" />

                    <div>
                        <h2 className="font-bold">Dołącz do szkoły</h2>
                        <p className="text-muted-foreground text-xs">
                            Wpisz 10-znakowy kod otrzymany od szkoły
                        </p>
                    </div>
                </div>

                <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Kod szkoły</FormLabel>
                            <FormControl>
                                <InputOTP
                                    maxLength={10}
                                    pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
                                    inputMode="text"
                                    autoComplete="off"
                                    name={field.name}
                                    value={
                                        typeof field.value === 'string'
                                            ? field.value
                                            : ''
                                    }
                                    onChange={(value) =>
                                        field.onChange(value.toUpperCase())
                                    }
                                    onBlur={field.onBlur}
                                    containerClassName="flex-wrap gap-1.5"
                                >
                                    {SCHOOL_CODE_GROUPS.map((group) => (
                                        <InputOTPGroup key={group[0]}>
                                            {group.map((index) => (
                                                <InputOTPSlot
                                                    key={index}
                                                    index={index}
                                                />
                                            ))}
                                        </InputOTPGroup>
                                    ))}
                                </InputOTP>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <Button
                    type="submit"
                    disabled={pending || !form.formState.isValid}
                    className="w-full sm:w-auto"
                >
                    <Send className="size-4 shrink-0" />
                    {pending ? 'Wysyłanie...' : 'Wyślij'}
                </Button>
            </form>
        </Form>
    );
};
