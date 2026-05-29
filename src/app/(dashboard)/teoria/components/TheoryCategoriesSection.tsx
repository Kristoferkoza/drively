import { SectionHeader } from '@/components/SectionHeader';

import { getTheoryCategoryHref } from '../lib/categories';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { TheoryModule } from '../lib/types';
import { CategoryListItem } from './CategoryListItem';

interface TheoryCategoriesSectionProps {
    modules: TheoryModule[];
    licenseCategoryCode: string;
}

export const TheoryCategoriesSection = ({
    modules,
    licenseCategoryCode,
}: TheoryCategoriesSectionProps) => (
    <div className="space-y-3">
        <SectionHeader label="Kategorie pytań" />

        {modules.length > 0 ? (
            <div className="space-y-2">
                {modules.map((module) => (
                    <CategoryListItem
                        key={module.id}
                        module={module}
                        href={getTheoryHrefWithLicenseCategory(
                            getTheoryCategoryHref(module),
                            licenseCategoryCode,
                        )}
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
