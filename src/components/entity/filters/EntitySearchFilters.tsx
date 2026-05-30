'use client';

import { useState, type ReactNode } from 'react';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import { EntityFiltersCard } from '../EntityFiltersCard';

interface EntitySearchFiltersProps {
    searchId: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchValue: string;
    onSearchChange(value: string): void;
    onSearchClear(): void;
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

            {hasInlineControls ? (
                <div
                    className={cn(
                        'flex min-w-0 items-center gap-2',
                        inlineControlsClassName,
                    )}
                >
                    {children}

                    {sheetFilters && onClearSheetFilters ? (
                        <FiltersSheet
                            open={isOpen}
                            onOpenChange={setIsOpen}
                            activeFiltersCount={activeFiltersCount}
                            onClear={onClearSheetFilters}
                        >
                            {sheetFilters}
                        </FiltersSheet>
                    ) : null}
                </div>
            ) : null}
        </div>
    );

    if (!card) {
        return <div className={className}>{content}</div>;
    }

    return (
        <EntityFiltersCard className={className} contentClassName="p-4">
            {content}
        </EntityFiltersCard>
    );
};
