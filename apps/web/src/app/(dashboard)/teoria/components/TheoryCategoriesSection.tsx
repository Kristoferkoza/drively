import { LockKeyhole } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SectionHeader } from '@/components/SectionHeader';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { getTheoryCategoryHref } from '../lib/categories';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { TheoryModule } from '../lib/types';
import { CategoryListItem } from './CategoryListItem';

interface TheoryCategoriesSectionProps {
    modules: TheoryModule[];
    licenseCategoryCode: string;
    hasTheoryAccess: boolean;
}

export const TheoryCategoriesSection = ({
    modules,
    licenseCategoryCode,
    hasTheoryAccess,
}: TheoryCategoriesSectionProps) => (
    <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
            <SectionHeader label="Kategorie pytań" />
            {!hasTheoryAccess && <Badge variant="secondary">Subskrypcja</Badge>}
        </div>

        {!hasTheoryAccess ? (
            <Card>
                <CardHeader className="gap-1">
                    <CardTitle>
                        <IconText icon={LockKeyhole} iconTone="primary">
                            Kategorie są częścią płatnego modułu teorii
                        </IconText>
                    </CardTitle>
                    <CardDescription>
                        Darmowy plan zostawia 1 egzamin próbny dziennie. Nauka
                        po kategoriach, szybka powtórka i praca na błędach
                        wymagają aktywnej subskrypcji.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground text-sm">
                        Wybierz jeden z planów powyżej, aby odblokować pełną
                        naukę teorii dla wybranej kategorii prawa jazdy.
                    </p>
                </CardContent>
            </Card>
        ) : modules.length > 0 ? (
            <div className="grid gap-2 sm:gap-3 lg:grid-cols-2">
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
