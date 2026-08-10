'use client';

import Link from 'next/link';

import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const ExamSheetPageActions = ({ backHref }: { backHref: string }) => (
    <div
        data-exam-sheet-print-chrome
        className="bg-card flex flex-col gap-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <h1 className="text-xl font-bold">Arkusz egzaminu wewnętrznego</h1>
            <p className="text-muted-foreground text-sm">
                Dokument przebiegu egzaminu z miejscem na podpis egzaminatora i
                osoby szkolonej.
            </p>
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
