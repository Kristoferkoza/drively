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
 * A consent link opens in a new tab.
 *
 * Reading the terms is part of answering the question, not a way out of it. In
 * the same tab the form unmounts, and the reader comes back to an empty one
 * having lost everything they typed.
 */
const LegalLink = ({ href, children }: { href: string; children: string }) => (
    <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary-text hover:underline"
    >
        {children}
        <span className="sr-only"> (otwiera się w nowej karcie)</span>
    </Link>
);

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
                    Akceptuję <LegalLink href="/regulamin">regulamin</LegalLink>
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
                    <LegalLink href="/polityka-prywatnosci">
                        politykę prywatności
                    </LegalLink>
                </>
            }
            labelClassName={labelClassName}
            submitValue={false}
        />
    </div>
);
