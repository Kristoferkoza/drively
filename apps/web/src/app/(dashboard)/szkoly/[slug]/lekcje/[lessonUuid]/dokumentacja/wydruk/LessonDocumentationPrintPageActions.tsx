'use client';

import Link from 'next/link';

import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const LessonDocumentationPrintPageActions = ({
    backHref,
}: {
    backHref: string;
}) => {
    const printPage = () => {
        window.print();
    };

    return (
        <div className="lesson-documentation-print-actions bg-card flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
                <h1 className="text-xl font-bold">
                    Widok wydruku dokumentacji lekcji
                </h1>
                <p className="text-muted-foreground text-sm">
                    Ten ekran pokazuje wyłącznie oficjalny payload dokumentacji,
                    bez notatek instruktorskich i prywatnych treści.
                </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild variant="outline" size="sm" icon={ArrowLeft}>
                    <Link href={backHref}>Wróć do lekcji</Link>
                </Button>
                <Button
                    type="button"
                    size="sm"
                    icon={Printer}
                    onClick={printPage}
                >
                    Drukuj / zapisz PDF
                </Button>
            </div>
        </div>
    );
};
