import Link from 'next/link';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { CheckboxFormField } from '@/components/form-fields';

import { legalRoutes } from '@/lib/routes';

/** The three answers every account has to give before it can be created. */
export interface LegalConsentValues {
    confirmData: boolean;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
}

const labelClassName = 'cursor-pointer text-sm leading-relaxed';

/** New tab: in the same one the form unmounts and the reader loses everything typed. */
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

/** The casts are the react-hook-form price for fixed names under a generic form type. */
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
                    <LegalLink href={legalRoutes.terms.format()}>
                        regulamin
                    </LegalLink>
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
                    <LegalLink href={legalRoutes.privacy.format()}>
                        politykę prywatności
                    </LegalLink>
                </>
            }
            labelClassName={labelClassName}
            submitValue={false}
        />
    </div>
);
