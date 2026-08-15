import { useFormContext } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';

import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

export const StepCredentials = () => {
    const { control } = useFormContext<RegisterFormValues>();

    return (
        <div className="space-y-4">
            <StepHeader
                title="Dane logowania"
                description="Tym adresem i hasłem będziesz się logować"
            />

            <InputFormField
                control={control}
                name="email"
                label="Adres e-mail"
                placeholder="jan@example.com"
                autoComplete="email"
                inputComponent={EmailInput}
            />

            <InputFormField
                control={control}
                name="password"
                label="Hasło"
                placeholder="Min. 10 znaków"
                autoComplete="new-password"
                inputComponent={PasswordInput}
            />

            <InputFormField
                control={control}
                name="confirmPassword"
                label="Potwierdź hasło"
                placeholder="Powtórz hasło"
                autoComplete="new-password"
                inputComponent={PasswordInput}
            />
        </div>
    );
};
