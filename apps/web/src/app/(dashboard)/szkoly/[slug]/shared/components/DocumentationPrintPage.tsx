import type { ReactNode } from 'react';

import { EmptyStateAction } from '@/components/EmptyState';
import { PrintPageActions } from '@/components/PrintPageActions';

import { isForbidden, type Forbidden } from '@/server';

import { AreaDenialState } from './AreaDenialState';
import { PrintRecordMissing } from './PrintRecordMissing';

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
            <PrintRecordMissing
                titleLevel={titleLevel}
                title={missingTitle}
                message={missingMessage}
                backHref={backHref}
                backLabel={backLabel}
            />
        );
    }

    return (
        <main className="mx-auto max-w-[210mm] space-y-4 p-4 sm:p-6">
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
