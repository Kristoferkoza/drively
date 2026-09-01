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
    children: React.ReactNode;
}

export const FiltersSheet = ({
    open,
    onOpenChange,
    title = 'Filtry',
    activeFiltersCount,
    onClear,
    children,
}: FiltersSheetProps) => (
    <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetTrigger asChild>
            <Button
                variant="outline"
                size="circle"
                icon={SlidersHorizontal}
                className="relative shrink-0"
                aria-label={title}
            >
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

            {/* The ring recipe paints 4px outside the field (ring-2
                ring-offset-2), and `overflow-y-auto` clips at the padding box
                on both axes: a box cannot scroll one axis and overflow the
                other, so the browser computes overflow-x as auto too. Without
                room the first field lost the top and every field lost the left
                edge of its ring. The negative margin gives that room back
                without moving the fields. */}
            <div className="custom-scrollbar -mx-1 mt-3 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pt-1 pb-4">
                {children}

                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={onClear}
                    disabled={activeFiltersCount === 0}
                >
                    Wyczyść dodatkowe filtry
                </Button>
            </div>
        </SheetContent>
    </Sheet>
);
