'use client';

import Link from 'next/link';

import { ArrowRightIcon, ShieldCheckIcon } from 'lucide-react';
import { useWatch } from 'react-hook-form';

import { UserAvatar } from '@/components/UserAvatar';
import {
    BirthDateFormField,
    CheckboxFormField,
    InputFormField,
} from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateErrorToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { BRAND_NAME } from '@/lib/brand';

import { completeSocialOnboarding } from '../lib/actions';
import {
    socialOnboardingSchema,
    type SocialOnboardingFormValues,
    type SocialOnboardingPreview,
} from '../lib/schemas';

const getProviderLabel = (provider: SocialOnboardingPreview['provider']) => {
    switch (provider) {
        case 'facebook':
            return 'Facebook';
        case 'google':
            return 'Google';
    }
};

const lockedFieldDescription =
    'To pole pochodzi od dostawcy logowania i nie może być edytowane podczas rejestracji.';

interface SocialOnboardingFormProps {
    preview: SocialOnboardingPreview;
}

export const SocialOnboardingForm = ({
    preview,
}: SocialOnboardingFormProps) => {
    const defaultValues: SocialOnboardingFormValues = {
        firstName: preview.firstName,
        lastName: preview.lastName,
        birthDate: '',
        email: preview.email,
        phone: '',
        confirmData: false,
        acceptTerms: false,
        acceptPrivacy: false,
    };

    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: completeSocialOnboarding,
            schema: socialOnboardingSchema,
            defaultFormValues: defaultValues,
        });

    useFormStateErrorToast(state);

    const allValues = useWatch({ control: form.control });
    const payload = JSON.stringify(allValues ?? defaultValues);
    const isLocked = (field: 'email' | 'firstName' | 'lastName') =>
        preview.lockedFields.includes(field);
    const fullName =
        `${preview.firstName} ${preview.lastName}`.trim() || preview.email;

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-label="Formularz uzupełnienia rejestracji społecznościowej"
                noValidate
            >
                <input type="hidden" name="payload" value={payload} />

                <div className="border-border bg-muted/30 flex items-center gap-4 rounded-2xl border p-4">
                    <UserAvatar
                        avatarUrl={preview.avatarUrl || undefined}
                        fullName={fullName}
                        className="size-12"
                    />
                    <div className="min-w-0 space-y-1">
                        <p className="text-sm font-bold">
                            Dane pobrane z konta{' '}
                            {getProviderLabel(preview.provider)}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            Uzupełnij brakujące informacje, aby aktywować konto{' '}
                            {BRAND_NAME}.
                        </p>
                    </div>
                    <ShieldCheckIcon
                        className="text-primary ml-auto hidden size-5 shrink-0 sm:block"
                        aria-hidden="true"
                    />
                </div>

                <InputFormField
                    control={form.control}
                    name="email"
                    label="Adres e-mail"
                    placeholder="jan@example.com"
                    autoComplete="email"
                    inputComponent={EmailInput}
                    disabled
                    description={lockedFieldDescription}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <InputFormField
                        control={form.control}
                        name="firstName"
                        label="Imię"
                        placeholder="Jan"
                        autoComplete="given-name"
                        disabled={isLocked('firstName')}
                        description={
                            isLocked('firstName')
                                ? lockedFieldDescription
                                : undefined
                        }
                    />

                    <InputFormField
                        control={form.control}
                        name="lastName"
                        label="Nazwisko"
                        placeholder="Kowalski"
                        autoComplete="family-name"
                        disabled={isLocked('lastName')}
                        description={
                            isLocked('lastName')
                                ? lockedFieldDescription
                                : undefined
                        }
                    />
                </div>

                <BirthDateFormField
                    control={form.control}
                    name="birthDate"
                    label="Data urodzenia"
                    placeholder="DD.MM.RRRR"
                    description="Wpisz datę w formacie DD.MM.RRRR (np. 05.11.2001)"
                />

                <InputFormField
                    control={form.control}
                    name="phone"
                    label="Numer telefonu"
                    type="tel"
                    placeholder="+48 123 456 789"
                    autoComplete="tel"
                />

                <div className="space-y-4">
                    <CheckboxFormField
                        control={form.control}
                        name="confirmData"
                        label="Potwierdzam, że podane przeze mnie dane są zgodne z prawdą"
                        className="rounded-none border-0 p-0"
                        labelClassName="cursor-pointer text-sm leading-relaxed"
                        submitValue={false}
                    />

                    <CheckboxFormField
                        control={form.control}
                        name="acceptTerms"
                        label={
                            <>
                                Akceptuję{' '}
                                <Link
                                    href="/regulamin"
                                    className="text-primary hover:underline"
                                >
                                    regulamin
                                </Link>
                            </>
                        }
                        className="rounded-none border-0 p-0"
                        labelClassName="cursor-pointer text-sm leading-relaxed"
                        submitValue={false}
                    />

                    <CheckboxFormField
                        control={form.control}
                        name="acceptPrivacy"
                        label={
                            <>
                                Akceptuję{' '}
                                <Link
                                    href="/polityka-prywatnosci"
                                    className="text-primary hover:underline"
                                >
                                    politykę prywatności
                                </Link>
                            </>
                        }
                        className="rounded-none border-0 p-0"
                        labelClassName="cursor-pointer text-sm leading-relaxed"
                        submitValue={false}
                    />
                </div>

                <Button type="submit" className="w-full" disabled={pending}>
                    Dokończ rejestrację
                    {pending ? (
                        <Spinner />
                    ) : (
                        <ArrowRightIcon
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                </Button>
            </form>
        </Form>
    );
};
