import Link from 'next/link';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { CheckboxFormField } from '@/components/form-fields';

/** The three answers every account has to give before it can be created. */
export interface LegalConsentValues {
    confirmData: boolean;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
}

const labelClassName = 'cursor-pointer text-sm leading-relaxed';

/**
 * Shown at the end of both ways into an account: the registration wizard and
 * social onboarding. The consents are a legal requirement, so they read the
 * same on both, and the shared field names are what keeps them that way. The
 * casts are the usual react-hook-form price for fixed names under a generic
 * form type; the constraint above is what makes them safe.
 */
export const LegalConsentFields = <
    TFieldValues extends FieldValues & LegalConsentValues,
>({
    control,
}: {
    control: Control<TFieldValues>;
}) => (
    <div className="space-y-4">
        <CheckboxFormField
            control={control}
            name={'confirmData' as FieldPath<TFieldValues>}
            label="Potwierdzam, że podane przeze mnie dane są zgodne z prawdą"
            labelClassName={labelClassName}
            submitValue={false}
        />

        <CheckboxFormField
            control={control}
            name={'acceptTerms' as FieldPath<TFieldValues>}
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
            labelClassName={labelClassName}
            submitValue={false}
        />

        <CheckboxFormField
            control={control}
            name={'acceptPrivacy' as FieldPath<TFieldValues>}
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
            labelClassName={labelClassName}
            submitValue={false}
        />
    </div>
);
