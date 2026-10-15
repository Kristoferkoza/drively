'use client';

import Link from 'next/link';

import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface PrintPageActionsProps {
    title: string;
    description: string;
    backHref: string;
    /** Names the destination for the reader. Defaults to the course screens. */
    backLabel?: string;
    /** The `data-*-print-chrome` attribute the page's print stylesheet hides. */
    chromeAttr?: string;
    /** `h2` where an area layout already titled the page above this chrome. */
    titleAs?: 'h1' | 'h2';
}

/** Actions stack under the description: two labels plus a description never fit one row. */
export const PrintPageActions = ({
    title,
    description,
    backHref,
    backLabel = 'Wróć do kursanta',
    chromeAttr,
    titleAs: TitleTag = 'h1',
}: PrintPageActionsProps) => (
    <div
        {...(chromeAttr ? { [chromeAttr]: '' } : {})}
        className="bg-card flex flex-col gap-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            {/* The document below prints the same title, so on screen it shows once. */}
            <TitleTag className="sr-only">{title}</TitleTag>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" icon={ArrowLeft}>
                <Link href={backHref}>{backLabel}</Link>
            </Button>
            <Button
                type="button"
                size="sm"
                icon={Printer}
                onClick={() => window.print()}
            >
                Drukuj / zapisz PDF
            </Button>
        </div>
    </div>
);
