import { SectionHeader } from '@/components/SectionHeader';

import { getTheoryCategoryHref } from '../lib/categories';
import type { TheoryModule } from '../lib/types';
import { CategoryListItem } from './CategoryListItem';

interface TheoryCategoriesSectionProps {
    modules: TheoryModule[];
}

export const TheoryCategoriesSection = ({
    modules,
}: TheoryCategoriesSectionProps) => (
    <div className="space-y-3">
        <SectionHeader label="Kategorie pytań" />

        {modules.length > 0 ? (
            <div className="space-y-2">
                {modules.map((module) => (
                    <CategoryListItem
                        key={module.id}
                        module={module}
                        href={getTheoryCategoryHref(module)}
                    />
                ))}
            </div>
        ) : (
            <div className="border-border bg-card rounded-lg border p-4">
                <p className="text-muted-foreground text-sm">
                    Nie udało się pobrać kategorii pytań. Spróbuj ponownie za
                    chwilę.
                </p>
            </div>
        )}
    </div>
);
