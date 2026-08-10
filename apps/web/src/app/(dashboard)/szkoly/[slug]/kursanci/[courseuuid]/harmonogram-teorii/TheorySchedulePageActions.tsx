'use client';

import Link from 'next/link';

import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const TheorySchedulePageActions = ({
    backHref,
}: {
    backHref: string;
}) => (
    <div
        data-theory-schedule-print-chrome
        className="bg-card flex flex-col gap-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <h1 className="text-xl font-bold">
                Harmonogram zajęć teoretycznych kursu
            </h1>
            <p className="text-muted-foreground text-sm">
                Dokument wymagany ustawą: terminy, miejsce i godziny zajęć
                teoretycznych tego kursu wraz z odnotowaną obecnością.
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
