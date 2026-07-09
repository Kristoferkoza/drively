'use client';

import { SlidersHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

interface FiltersSheetProps {
    open: boolean;
    onOpenChange(open: boolean): void;
    title?: string;
    activeFiltersCount: number;
    onClear: () => void;
    clearText?: string;
    children: React.ReactNode;
}

export const FiltersSheet = ({
    open,
    onOpenChange,
    title = 'Filtry',
    activeFiltersCount,
    onClear,
    clearText = 'Wyczyść dodatkowe filtry',
    children,
}: FiltersSheetProps) => (
    <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetTrigger asChild>
            <Button
                variant="outline"
                size="circle"
                className="relative shrink-0"
                aria-label={title}
            >
                <SlidersHorizontal className="size-4 shrink-0" />

                {activeFiltersCount > 0 && (
                    <span className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-xs">
                        {activeFiltersCount}
                    </span>
                )}
            </Button>
        </SheetTrigger>

        <SheetContent className="overflow-hidden">
            <SheetHeader>
                <SheetTitle>{title}</SheetTitle>
            </SheetHeader>

            <div className="custom-scrollbar mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 pb-4">
                {children}

                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={onClear}
                    disabled={activeFiltersCount === 0}
                >
                    {clearText}
                </Button>
            </div>
        </SheetContent>
    </Sheet>
);
