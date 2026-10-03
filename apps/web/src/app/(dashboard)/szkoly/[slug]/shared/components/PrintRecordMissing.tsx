import Link from 'next/link';

import { ErrorBox } from '@/components/ErrorBox';
import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

interface PrintRecordMissingProps {
    // 1 where the page has no other heading above it, 2 where the panel layout provides one.
    titleLevel: 1 | 2;
    title: string;
    message: string;
    backHref: string;
    backLabel: string;
}

export const PrintRecordMissing = ({
    titleLevel,
    title,
    message,
    backHref,
    backLabel,
}: PrintRecordMissingProps) => (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
        <Heading level={titleLevel} size="lg">
            {title}
        </Heading>
        <ErrorBox>{message}</ErrorBox>
        <Button asChild variant="outline">
            <Link href={backHref}>{backLabel}</Link>
        </Button>
    </main>
);
