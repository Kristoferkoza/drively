import Link from 'next/link';

import { useTranslations } from 'next-intl';
import { useFormContext } from 'react-hook-form';

import { CheckboxFormField } from '@/components/form-fields';

import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

const DataSummary = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold">{value}</span>
    </div>
);

export const StepConfirmation = () => {
    const t = useTranslations('auth.register.steps.confirm');
    const { control, watch } = useFormContext<RegisterFormValues>();
    const v = watch();

    return (
        <div className="space-y-5">
            <StepHeader title={t('title')} description={t('description')} />

            <div className="bg-muted/30 space-y-3 rounded-2xl p-5">
                <DataSummary
                    label={t('summaryFullName')}
                    value={`${v.firstName} ${v.lastName}`}
                />
                <DataSummary
                    label={t('summaryBirthDate')}
                    value={v.birthDate || '-'}
                />
                <DataSummary label={t('summaryEmail')} value={v.email || '-'} />
                <DataSummary label={t('summaryPhone')} value={v.phone || '-'} />
            </div>

            <div className="space-y-4">
                <CheckboxFormField
                    control={control}
                    name="confirmData"
                    label={t('confirmDataLabel')}
                    className="rounded-none border-0 p-0"
                    labelClassName="cursor-pointer text-sm leading-relaxed"
                    submitValue={false}
                />

                <CheckboxFormField
                    control={control}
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
                    control={control}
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
        </div>
    );
};
