import Link from 'next/link';

import { useFormContext } from 'react-hook-form';

import { CheckboxFormField } from '@/components/form-fields';

import { formatDate } from '@/lib/formatters/date';

import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

const DataSummary = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold">{value}</span>
    </div>
);

export const StepConfirmation = () => {
    const { control, watch } = useFormContext<RegisterFormValues>();
    const v = watch();

    return (
        <div className="space-y-5">
            <StepHeader
                title="Potwierdzenie"
                description="Sprawdź dane i zaakceptuj wymagane zgody"
            />

            <div className="bg-muted/30 space-y-3 rounded-lg p-5">
                <DataSummary
                    label="Imię i nazwisko"
                    value={`${v.firstName} ${v.lastName}`}
                />
                <DataSummary
                    label="Data urodzenia"
                    value={formatDate(v.birthDate)}
                />
                <DataSummary label="Adres e-mail" value={v.email || '-'} />
                <DataSummary label="Telefon" value={v.phone || '-'} />
            </div>

            <div className="space-y-4">
                <CheckboxFormField
                    control={control}
                    name="confirmData"
                    label="Potwierdzam, że podane przeze mnie dane są zgodne z prawdą"
                    labelClassName="cursor-pointer text-sm leading-relaxed"
                    submitValue={false}
                />

                <CheckboxFormField
                    control={control}
                    name="acceptTerms"
                    label={
                        <>
                            Akceptuję{' '}
                            <Link
                                href="/regulamin"
                                className="text-primary-text hover:underline"
                            >
                                regulamin
                            </Link>
                        </>
                    }
                    labelClassName="cursor-pointer text-sm leading-relaxed"
                    submitValue={false}
                />

                <CheckboxFormField
                    control={control}
                    name="acceptPrivacy"
                    label={
                        <>
                            Akceptuję{' '}
                            <Link
                                href="/polityka-prywatnosci"
                                className="text-primary-text hover:underline"
                            >
                                politykę prywatności
                            </Link>
                        </>
                    }
                    labelClassName="cursor-pointer text-sm leading-relaxed"
                    submitValue={false}
                />
            </div>
        </div>
    );
};
