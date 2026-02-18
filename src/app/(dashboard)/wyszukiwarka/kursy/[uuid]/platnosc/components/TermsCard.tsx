import Link from 'next/link';

import { FileText } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';

interface TermsCardProps {
    acceptedTerms: boolean;
    setAcceptedTerms: (v: boolean) => void;
    acceptedPolicy: boolean;
    setAcceptedPolicy: (v: boolean) => void;
}

export const TermsCard = ({
    acceptedTerms,
    setAcceptedTerms,
    acceptedPolicy,
    setAcceptedPolicy,
}: TermsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <FileText className="size-4 shrink-0" aria-hidden="true" />
                Warunki zapisu
            </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
                <Checkbox
                    id="terms"
                    checked={acceptedTerms}
                    onCheckedChange={(checked) =>
                        setAcceptedTerms(checked === true)
                    }
                />
                <label
                    htmlFor="terms"
                    className="text-muted-foreground cursor-pointer text-sm"
                >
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
                </label>
            </div>

            <div className="flex items-center gap-3">
                <Checkbox
                    id="policy"
                    checked={acceptedPolicy}
                    onCheckedChange={(checked) =>
                        setAcceptedPolicy(checked === true)
                    }
                />
                <label
                    htmlFor="policy"
                    className="text-muted-foreground cursor-pointer text-sm"
                >
                    Zapoznałem się z polityką zwrotów i rezygnacji.
                </label>
            </div>
        </CardContent>
    </Card>
);
