import { useFormContext } from 'react-hook-form';

import { formatDate } from '@/lib/formatters/date';
import { formatFullName } from '@/lib/formatters/name';

import { LegalConsentFields } from '../../components/LegalConsentFields';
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
                    value={formatFullName(v)}
                />
                <DataSummary
                    label="Data urodzenia"
                    value={formatDate(v.birthDate)}
                />
                <DataSummary label="Adres e-mail" value={v.email || '-'} />
                <DataSummary label="Telefon" value={v.phone || '-'} />
            </div>

            <LegalConsentFields control={control} />
        </div>
    );
};
