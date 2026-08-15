import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { DateFieldFormField, InputFormField } from '@/components/form-fields';

/** What both ways into an account ask the person for, beyond the credentials. */
export interface PersonalDetailsValues {
    firstName: string;
    lastName: string;
    birthDate: string;
    phone: string;
}

type LockableField = 'firstName' | 'lastName';

/**
 * The same four questions in the registration wizard and in social onboarding,
 * where a provider may have answered the name already. A locked field is shown
 * rather than hidden, so the person can see what the provider sent.
 */
export const PersonalDetailsFields = <
    TFieldValues extends FieldValues & PersonalDetailsValues,
>({
    control,
    lockedFields = [],
    lockedDescription,
}: {
    control: Control<TFieldValues>;
    lockedFields?: readonly LockableField[];
    lockedDescription?: string;
}) => {
    const describeLock = (field: LockableField) =>
        lockedFields.includes(field) ? lockedDescription : undefined;

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                <InputFormField
                    control={control}
                    name={'firstName' as FieldPath<TFieldValues>}
                    label="Imię"
                    placeholder="Jan"
                    autoComplete="given-name"
                    disabled={lockedFields.includes('firstName')}
                    description={describeLock('firstName')}
                />

                <InputFormField
                    control={control}
                    name={'lastName' as FieldPath<TFieldValues>}
                    label="Nazwisko"
                    placeholder="Kowalski"
                    autoComplete="family-name"
                    disabled={lockedFields.includes('lastName')}
                    description={describeLock('lastName')}
                />
            </div>

            <DateFieldFormField
                control={control}
                name={'birthDate' as FieldPath<TFieldValues>}
                label="Data urodzenia"
                description="Podaj dzień, miesiąc i rok (np. 05.11.2001)"
            />

            <InputFormField
                control={control}
                name={'phone' as FieldPath<TFieldValues>}
                label="Numer telefonu"
                type="tel"
                placeholder="+48 123 456 789"
                autoComplete="tel"
            />
        </>
    );
};
