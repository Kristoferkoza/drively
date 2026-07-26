'use client';

import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const AuthorityReportPrintButton = () => (
    <Button type="button" size="sm" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden="true" />
        Drukuj / zapisz PDF
    </Button>
);
