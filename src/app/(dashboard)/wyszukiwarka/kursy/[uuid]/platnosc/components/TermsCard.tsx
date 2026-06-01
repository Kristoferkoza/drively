import Link from 'next/link';

import { FileText } from 'lucide-react';
import type { Control } from 'react-hook-form';

import { CheckboxFormField } from '@/components/form-fields';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseCheckoutInput } from '../lib/schemas';

interface TermsCardProps {
    control: Control<CourseCheckoutInput>;
}

export const TermsCard = ({ control }: TermsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <FileText className="size-4 shrink-0" aria-hidden="true" />
                Warunki zapisu
            </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
            <CheckboxFormField
                control={control}
                name="acceptedTerms"
                className="border-0 p-0"
                contentClassName="space-y-0"
                labelClassName="text-muted-foreground cursor-pointer text-sm font-normal"
                label={
                    <>
                        Akceptuję{' '}
                        <Link
                            href="/regulamin"
                            className="focus-ring text-primary rounded-md underline underline-offset-4"
                        >
                            regulamin serwisu
                        </Link>{' '}
                        oraz{' '}
                        <Link
                            href="/warunki-kursu"
                            className="focus-ring text-primary rounded-md underline underline-offset-4"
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
                className="border-0 p-0"
                contentClassName="space-y-0"
                labelClassName="text-muted-foreground cursor-pointer text-sm font-normal"
                label="Zapoznałem się z polityką zwrotów i rezygnacji."
            />
        </CardContent>
    </Card>
);
