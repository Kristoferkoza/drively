import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface PublicGuideHeaderProps {
    title: string;
    description: string;
    /** Where a reader who finished this page should go next. */
    action?: { href: string; label: string };
}

/**
 * The heading of a driver zone guide read without an account (L26-DZ-04).
 *
 * Not `DashboardHeader`: that one opens with "Wróć do Strefy kierowcy", which
 * is a sentence about a panel the reader has never seen. Somebody who arrived
 * here from a search engine is on an article, and the only thing worth offering
 * at the top of an article is the next step, not a way back into a hub.
 */
export const PublicGuideHeader = ({
    title,
    description,
    action,
}: PublicGuideHeaderProps) => (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl space-y-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight">
                {title}
            </h1>
            <p className="text-muted-foreground">{description}</p>
        </div>

        {action && (
            <Button asChild size="sm" variant="outline">
                <Link href={action.href}>
                    {action.label}
                    <ArrowRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        )}
    </header>
);
