'use client';

import { ArrowRightIcon, ShieldCheckIcon } from 'lucide-react';
import { useWatch } from 'react-hook-form';

import { UserAvatar } from '@/components/UserAvatar';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateErrorToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { BRAND_NAME } from '@/lib/brand';
import { formatFullName } from '@/lib/formatters/name';

import { LegalConsentFields } from '../../../../components/LegalConsentFields';
import { PersonalDetailsFields } from '../../../../components/PersonalDetailsFields';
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
    const fullName = formatFullName(preview, preview.email);

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-label="Formularz uzupełnienia rejestracji społecznościowej"
                noValidate
            >
                <input type="hidden" name="payload" value={payload} />

                <div className="border-border bg-muted/30 flex items-center gap-4 rounded-lg border p-4">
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
                        className="text-primary-text ml-auto hidden size-5 shrink-0 sm:block"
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

                <PersonalDetailsFields
                    control={form.control}
                    lockedFields={preview.lockedFields.filter(
                        (field): field is 'firstName' | 'lastName' =>
                            field !== 'email',
                    )}
                    lockedDescription={lockedFieldDescription}
                />

                <LegalConsentFields control={form.control} />

                <Button
                    type="submit"
                    className="w-full"
                    icon={ArrowRightIcon}
                    iconPosition="end"
                    loading={pending}
                >
                    Dokończ rejestrację
                </Button>
            </form>
        </Form>
    );
};
