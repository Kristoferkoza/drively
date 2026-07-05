import { useTranslations } from 'next-intl';
import { useFormContext } from 'react-hook-form';

import { DateFieldFormField, InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';

import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

export const StepPersonal = () => {
    const t = useTranslations('auth.register.steps.personal');
    const { control } = useFormContext<RegisterFormValues>();

    return (
        <div className="space-y-4">
            <StepHeader title={t('title')} description={t('description')} />

            <div className="grid gap-4 sm:grid-cols-2">
                <InputFormField
                    control={control}
                    name="firstName"
                    label={t('firstNameLabel')}
                    placeholder={t('firstNamePlaceholder')}
                    autoComplete="given-name"
                />

                <InputFormField
                    control={control}
                    name="lastName"
                    label={t('lastNameLabel')}
                    placeholder={t('lastNamePlaceholder')}
                    autoComplete="family-name"
                />
            </div>

            <DateFieldFormField
                control={control}
                name="birthDate"
                label={t('birthDateLabel')}
                description={t('birthDateDescription')}
            />

            <InputFormField
                control={control}
                name="email"
                label={t('emailLabel')}
                placeholder={t('emailPlaceholder')}
                autoComplete="email"
                inputComponent={EmailInput}
            />

            <InputFormField
                control={control}
                name="phone"
                label={t('phoneLabel')}
                type="tel"
                placeholder={t('phonePlaceholder')}
                autoComplete="tel"
            />

            <InputFormField
                control={control}
                name="password"
                label={t('passwordLabel')}
                placeholder={t('passwordPlaceholder')}
                autoComplete="new-password"
                inputComponent={PasswordInput}
            />

            <InputFormField
                control={control}
                name="confirmPassword"
                label={t('confirmPasswordLabel')}
                placeholder={t('confirmPasswordPlaceholder')}
                autoComplete="new-password"
                inputComponent={PasswordInput}
            />
        </div>
    );
};
