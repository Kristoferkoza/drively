'use client';

import { Button } from '@/components/ui/button';

import type { LicenseCategoryCode } from '@/lib/category';
import { cn } from '@/lib/cn';

interface CategoryFilterProps {
    groupId: string;
    categories: LicenseCategoryCode[];
    selectedCategory: LicenseCategoryCode | null;
    onChangeCategory: (category: LicenseCategoryCode | null) => void;
}

export const CategoryFilter = ({
    groupId,
    categories,
    selectedCategory,
    onChangeCategory,
}: CategoryFilterProps) => (
    <fieldset className="space-y-2">
        <legend className="text-muted-foreground text-sm" id={groupId}>
            Wybierz kategorię
        </legend>

        <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-labelledby={groupId}
        >
            <Button
                type="button"
                variant={selectedCategory === null ? 'default' : 'outline'}
                size="xs"
                aria-pressed={selectedCategory === null}
                onClick={() => onChangeCategory(null)}
                className={cn(selectedCategory === null && 'font-bold')}
            >
                Wszystkie
            </Button>

            {categories.map((cat) => {
                const isActive = selectedCategory === cat;

                return (
                    <Button
                        key={cat}
                        type="button"
                        variant={isActive ? 'default' : 'outline'}
                        size="xs"
                        aria-pressed={isActive}
                        onClick={() => onChangeCategory(cat)}
                        className={cn(isActive && 'font-bold')}
                    >
                        Kat. {cat}
                    </Button>
                );
            })}
        </div>
    </fieldset>
);
