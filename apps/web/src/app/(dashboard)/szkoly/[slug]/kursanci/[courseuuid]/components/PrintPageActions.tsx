'use client';

import Link from 'next/link';

import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface PrintPageActionsProps {
    title: string;
    description: string;
    backHref: string;
    /**
     * The `data-*-print-chrome` attribute the page's print stylesheet hides when
     * printing. Omitted for screens whose print CSS hides the bar another way.
     */
    chromeAttr?: string;
}

/**
 * The shared action bar for the course print screens: title, description, a
 * back link and a print button. The actions stack under the heading rather than
 * sitting beside it, because two labels plus a two-line description never fit
 * one row at panel widths and broke in an arbitrary place on almost every
 * screen.
 */
export const PrintPageActions = ({
    title,
    description,
    backHref,
    chromeAttr,
}: PrintPageActionsProps) => (
    <div
        {...(chromeAttr ? { [chromeAttr]: '' } : {})}
        className="bg-card flex flex-col gap-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <h1 className="text-xl font-bold">{title}</h1>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" icon={ArrowLeft}>
                <Link href={backHref}>Wróć do kursanta</Link>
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
