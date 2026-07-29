'use client';

import Link from 'next/link';

import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const EnrollmentDocumentationCardPrintPageActions = ({
    backHref,
}: {
    backHref: string;
}) => {
    const printPage = () => {
        window.print();
    };

    return (
        // The actions sit under the heading rather than beside it: the two
        // labels plus a two-line description never fit one row at panel widths,
        // so the row broke in an arbitrary place on almost every screen.
        <div className="bg-card flex flex-col gap-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h1 className="text-xl font-bold">
                    Widok wydruku dokumentacji jazd kursanta
                </h1>
                <p className="text-muted-foreground text-sm">
                    Ten ekran pokazuje zbiorczy dokument oficjalnej dokumentacji
                    jazd, gotowy do wydruku lub zapisu jako PDF.
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                    <Link href={backHref}>
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Wróć do kursanta
                    </Link>
                </Button>
                <Button type="button" size="sm" onClick={printPage}>
                    <Printer className="size-4" aria-hidden="true" />
                    Drukuj / zapisz PDF
                </Button>
            </div>
        </div>
    );
};
