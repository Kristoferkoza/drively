import type { ReactNode } from 'react';
import Link from 'next/link';

import { AlertCircle } from 'lucide-react';

import { EmptyStateAction } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { PrintPageActions } from '@/components/PrintPageActions';
import { Button } from '@/components/ui/button';

import { isForbidden, type Forbidden } from '@/server';

import { AreaDenialState } from './AreaDenialState';

interface DocumentationPrintPageProps<T> {
    record: T | Forbidden | null;
    // 1 where the page has no other heading above it, 2 where the panel layout provides one.
    titleLevel: 1 | 2;
    backHref: string;
    backLabel: string;
    missingTitle: string;
    missingMessage: string;
    routeStyles: string;
    printTitle: string;
    printDescription: string;
    children: (record: T) => ReactNode;
}

// A print route of the official lesson documentation. A missing permission and a missing
// record are two different answers, and only a found record gets the print toolbar.
export function DocumentationPrintPage<T>({
    record,
    titleLevel,
    backHref,
    backLabel,
    missingTitle,
    missingMessage,
    routeStyles,
    printTitle,
    printDescription,
    children,
}: DocumentationPrintPageProps<T>) {
    const titleAs = titleLevel === 1 ? 'h1' : 'h2';

    if (isForbidden(record)) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <AreaDenialState
                    titleAs={titleAs}
                    denied="action:view_lesson_documentation"
                    action={
                        <EmptyStateAction href={backHref} variant="outline">
                            {backLabel}
                        </EmptyStateAction>
                    }
                />
            </main>
        );
    }

    if (!record) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <Heading level={titleLevel} size="lg">
                    {missingTitle}
                </Heading>
                <div
                    role="alert"
                    className="text-danger-text rounded-md border border-red-600/30 bg-red-600/10 p-4 text-sm"
                >
                    <div className="flex items-start gap-2">
                        <AlertCircle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <p>{missingMessage}</p>
                    </div>
                </div>
                <Button asChild variant="outline">
                    <Link href={backHref}>{backLabel}</Link>
                </Button>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
            <style>{routeStyles}</style>
            <PrintPageActions
                titleAs={titleAs}
                title={printTitle}
                description={printDescription}
                backHref={backHref}
                backLabel={backLabel}
            />
            {children(record)}
        </main>
    );
}
