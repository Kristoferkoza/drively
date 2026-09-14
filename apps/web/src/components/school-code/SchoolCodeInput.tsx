'use client';

import { REGEXP_ONLY_DIGITS_AND_CHARS } from 'input-otp';
import { KeyRound, Send } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { ErrorBox } from '@/components/ErrorBox';
import { Heading } from '@/components/Heading';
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

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { requestJoinSchoolAction, schoolCodeSchema } from '@/lib/school-code';

// School code is 10 alphanumeric characters - split into 5 readable pairs.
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
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="bg-card border-border space-y-4 rounded-lg border p-5"
                aria-label="Formularz dołączenia do szkoły"
                noValidate
            >
                <div className="flex gap-3">
                    <BgIcon icon={KeyRound} color="navy" />

                    <div>
                        <Heading level={2}>Dołącz do szkoły</Heading>
                        <p className="text-muted-foreground text-xs">
                            Wpisz 10-znakowy kod otrzymany od szkoły
                        </p>
                    </div>
                </div>

                {/* showErrorToast is off below, so without this
                 * box a failed submit (e.g. an unknown code) left the form
                 * looking exactly as it did before sending. */}
                {!state.success && state.message && (
                    <ErrorBox>{state.message}</ErrorBox>
                )}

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
                    icon={Send}
                    disabled={pending || !form.formState.isValid}
                    className="w-full sm:w-auto"
                >
                    {pending ? 'Wysyłanie...' : 'Wyślij'}
                </Button>
            </form>
        </Form>
    );
};
