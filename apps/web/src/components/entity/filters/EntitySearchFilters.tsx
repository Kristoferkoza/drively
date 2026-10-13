'use client';

import { useState, type ReactNode } from 'react';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

interface EntitySearchFiltersProps {
    searchId: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchValue: string;
    onSearchChange: (value: string) => void;
    onSearchClear: () => void;
    children?: ReactNode;
    sheetFilters?: ReactNode;
    activeFiltersCount?: number;
    onClearSheetFilters?: () => void;
    card?: boolean;
    className?: string;
    contentClassName?: string;
    inlineControlsClassName?: string;
}

/**
 * Shared search + primary filters + sheet layout used by school entity lists.
 */
export const EntitySearchFilters = ({
    searchId,
    searchLabel,
    searchPlaceholder,
    searchValue,
    onSearchChange,
    onSearchClear,
    children,
    sheetFilters,
    activeFiltersCount = 0,
    onClearSheetFilters,
    card = true,
    className,
    contentClassName,
    inlineControlsClassName,
}: EntitySearchFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const hasInlineControls = Boolean(children) || Boolean(sheetFilters);

    const content = (
        <div className={cn('space-y-3', contentClassName)}>
            <div className="space-y-2">
                <Label htmlFor={searchId} className="sr-only">
                    {searchLabel}
                </Label>
                <SearchInput
                    id={searchId}
                    placeholder={searchPlaceholder}
                    value={searchValue}
                    onChange={(event) => onSearchChange(event.target.value)}
                    onClear={onSearchClear}
                    className="w-full"
                />
            </div>

            {hasInlineControls && (
                // A control never shrinks below its chosen value: one that no
                // longer fits moves to the next line instead of cutting it.
                <div
                    className={cn(
                        'flex min-w-0 flex-wrap items-center gap-2 *:min-w-fit',
                        inlineControlsClassName,
                    )}
                >
                    {children}

                    {sheetFilters && onClearSheetFilters && (
                        <FiltersSheet
                            open={isOpen}
                            onOpenChange={setIsOpen}
                            activeFiltersCount={activeFiltersCount}
                            onClear={onClearSheetFilters}
                        >
                            {sheetFilters}
                        </FiltersSheet>
                    )}
                </div>
            )}
        </div>
    );

    if (!card) {
        return <div className={className}>{content}</div>;
    }

    return (
        <Card className={className}>
            <CardContent className="p-4">{content}</CardContent>
        </Card>
    );
};
