import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';

interface FilterSheetFieldProps {
    id?: string;
    label: string;
    children: ReactNode;
}

/**
 * Labelled field wrapper for non-select controls inside the shared filters sheet.
 */
export const FilterSheetField = ({
    id,
    label,
    children,
}: FilterSheetFieldProps) => (
    <div className="space-y-2">
        <Label htmlFor={id}>{label}</Label>
        {children}
    </div>
);
