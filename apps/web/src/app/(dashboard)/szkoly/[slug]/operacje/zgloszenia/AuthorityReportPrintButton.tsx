'use client';

import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const AuthorityReportPrintButton = () => (
    <Button
        type="button"
        size="sm"
        icon={Printer}
        onClick={() => window.print()}
    >
        Drukuj / zapisz PDF
    </Button>
);
