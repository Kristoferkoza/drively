import Link from 'next/link';

import { FileText } from 'lucide-react';
import type { Control } from 'react-hook-form';

import { IconText } from '@/components/IconText';
import { CheckboxFormField } from '@/components/form-fields';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { legalRoutes } from '@/lib/routes';

import type { CourseCheckoutInput } from '../lib/schemas';

// Every document named in a consent is linked, and every link comes from
// `legalRoutes`. A checkbox that asks for agreement to something the reader
// cannot open is not a consent, and that is what `/warunki-kursu` was until it
// had a page behind it.
const consentLinkClassName =
    'focus-visible:focus-ring text-primary-text rounded-md underline underline-offset-4';

interface TermsCardProps {
    control: Control<CourseCheckoutInput>;
}

export const TermsCard = ({ control }: TermsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>
                <IconText icon={FileText} size="sm">
                    Warunki zapisu
                </IconText>
            </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
            <CheckboxFormField
                control={control}
                name="acceptedTerms"
                contentClassName="space-y-0"
                labelClassName="text-muted-foreground cursor-pointer text-sm font-normal"
                label={
                    <>
                        Akceptuję{' '}
                        <Link
                            href={legalRoutes.terms.format()}
                            className={consentLinkClassName}
                        >
                            regulamin serwisu
                        </Link>{' '}
                        oraz{' '}
                        <Link
                            href={legalRoutes.courseTerms.format()}
                            className={consentLinkClassName}
                        >
                            warunki uczestnictwa w kursie
                        </Link>
                        .
                    </>
                }
            />

            <CheckboxFormField
                control={control}
                name="acceptedPolicy"
                contentClassName="space-y-0"
                labelClassName="text-muted-foreground cursor-pointer text-sm font-normal"
                label={
                    <>
                        Potwierdzam zapoznanie się z{' '}
                        <Link
                            href={legalRoutes.refunds.format()}
                            className={consentLinkClassName}
                        >
                            polityką zwrotów i rezygnacji
                        </Link>
                        .
                    </>
                }
            />

            <CheckboxFormField
                control={control}
                name="acceptedServiceStart"
                contentClassName="space-y-0"
                labelClassName="text-muted-foreground cursor-pointer text-sm font-normal"
                label="Żądam rozpoczęcia szkolenia przed upływem terminu odstąpienia od umowy. Wiem, że w razie odstąpienia zapłacę za zrealizowane już zajęcia."
            />
        </CardContent>
    </Card>
);
