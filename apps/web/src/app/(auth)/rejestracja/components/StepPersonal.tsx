import { useFormContext } from 'react-hook-form';

import { DateFieldFormField, InputFormField } from '@/components/form-fields';

import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

export const StepPersonal = () => {
    const { control } = useFormContext<RegisterFormValues>();

    return (
        <div className="space-y-4">
            <StepHeader
                title="Dane osobowe"
                description="Podaj podstawowe informacje o sobie"
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <InputFormField
                    control={control}
                    name="firstName"
                    label="Imię"
                    placeholder="Jan"
                    autoComplete="given-name"
                />

                <InputFormField
                    control={control}
                    name="lastName"
                    label="Nazwisko"
                    placeholder="Kowalski"
                    autoComplete="family-name"
                />
            </div>

            <DateFieldFormField
                control={control}
                name="birthDate"
                label="Data urodzenia"
                description="Podaj dzień, miesiąc i rok (np. 05.11.2001)"
            />

            <InputFormField
                control={control}
                name="phone"
                label="Numer telefonu"
                type="tel"
                placeholder="+48 123 456 789"
                autoComplete="tel"
            />
        </div>
    );
};
