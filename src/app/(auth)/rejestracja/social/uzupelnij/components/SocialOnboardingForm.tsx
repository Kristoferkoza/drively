'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import { ArrowRightIcon, ShieldCheckIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';

import { UserAvatar } from '@/components/UserAvatar';
import {
    CheckboxFormField,
    DateFieldFormField,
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
    createSocialOnboardingSchema,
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

interface SocialOnboardingFormProps {
    preview: SocialOnboardingPreview;
}

export const SocialOnboardingForm = ({
    preview,
}: SocialOnboardingFormProps) => {
    const t = useTranslations('auth.socialOnboarding');
    const tErrors = useTranslations('auth.socialOnboarding.errors');

    const schema = useMemo(
        () => createSocialOnboardingSchema(tErrors),
        [tErrors],
    );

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
            schema,
            defaultFormValues: defaultValues,
        });

    useFormStateErrorToast(state);

    const allValues = useWatch({ control: form.control });
    const payload = JSON.stringify(allValues ?? defaultValues);
    const isLocked = (field: 'email' | 'firstName' | 'lastName') =>
        preview.lockedFields.includes(field);
    const fullName =
        `${preview.firstName} ${preview.lastName}`.trim() || preview.email;
    const lockedFieldDescription = t('lockedFieldDescription');

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-label={t('formAriaLabel')}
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
                            {t('dataFromProvider', {
                                provider: getProviderLabel(preview.provider),
                            })}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {t('completeInfoPrompt', { brand: BRAND_NAME })}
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
                    label={t('emailLabel')}
                    placeholder={t('emailPlaceholder')}
                    autoComplete="email"
                    inputComponent={EmailInput}
                    disabled
                    description={lockedFieldDescription}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <InputFormField
                        control={form.control}
                        name="firstName"
                        label={t('firstNameLabel')}
                        placeholder={t('firstNamePlaceholder')}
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
                        label={t('lastNameLabel')}
                        placeholder={t('lastNamePlaceholder')}
                        autoComplete="family-name"
                        disabled={isLocked('lastName')}
                        description={
                            isLocked('lastName')
                                ? lockedFieldDescription
                                : undefined
                        }
                    />
                </div>

                <DateFieldFormField
                    control={form.control}
                    name="birthDate"
                    label={t('birthDateLabel')}
                    description={t('birthDateDescription')}
                />

                <InputFormField
                    control={form.control}
                    name="phone"
                    label={t('phoneLabel')}
                    type="tel"
                    placeholder={t('phonePlaceholder')}
                    autoComplete="tel"
                />

                <div className="space-y-4">
                    <CheckboxFormField
                        control={form.control}
                        name="confirmData"
                        label={t('confirmDataLabel')}
                        className="rounded-none border-0 p-0"
                        labelClassName="cursor-pointer text-sm leading-relaxed"
                        submitValue={false}
                    />

                    <CheckboxFormField
                        control={form.control}
                        name="acceptTerms"
                        label={
                            <>
                                {t('agreePrefix')}{' '}
                                <Link
                                    href="/regulamin"
                                    className="text-primary hover:underline"
                                >
                                    {t('termsLinkText')}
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
                                {t('agreePrefix')}{' '}
                                <Link
                                    href="/polityka-prywatnosci"
                                    className="text-primary hover:underline"
                                >
                                    {t('privacyLinkText')}
                                </Link>
                            </>
                        }
                        className="rounded-none border-0 p-0"
                        labelClassName="cursor-pointer text-sm leading-relaxed"
                        submitValue={false}
                    />
                </div>

                <Button type="submit" className="w-full" disabled={pending}>
                    {t('submit')}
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
