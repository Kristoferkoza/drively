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

import { isModuleEnabled } from '@/lib/feature-flags';
import { MOCK_EXAM_FORMS } from '@/lib/theory-exam-facts';
import { formatCountPl } from '@/utils/pluralize-pl';

import { getTheoryCategoryHref } from '../lib/categories';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { TheoryModule } from '../lib/types';
import { CategoryListItem } from './CategoryListItem';

// With the marketplace off nothing is sold, so the locked state names the only
// way in, the school opening it, instead of a plan to pick.
const canBuyAccess = isModuleEnabled('marketplace');

interface TheoryCategoriesSectionProps {
    modules: TheoryModule[];
    licenseCategoryCode: string;
    hasTheoryAccess: boolean;
    freeExamAttemptsPerDay: number;
}

export const TheoryCategoriesSection = ({
    modules,
    licenseCategoryCode,
    hasTheoryAccess,
    freeExamAttemptsPerDay,
}: TheoryCategoriesSectionProps) => (
    <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
            <SectionHeader label="Kategorie pytań" />
            {!hasTheoryAccess && (
                <Badge variant="secondary">
                    {canBuyAccess ? 'Subskrypcja' : 'Pełny dostęp'}
                </Badge>
            )}
        </div>

        {!hasTheoryAccess ? (
            <Card>
                <CardHeader className="gap-1">
                    <CardTitle>
                        <IconText icon={LockKeyhole} iconTone="primary">
                            {canBuyAccess
                                ? 'Kategorie są częścią płatnego modułu teorii'
                                : 'Kategorie są częścią pełnego dostępu do teorii'}
                        </IconText>
                    </CardTitle>
                    <CardDescription>
                        Darmowy plan zostawia{' '}
                        {formatCountPl(freeExamAttemptsPerDay, MOCK_EXAM_FORMS)}{' '}
                        dziennie. Nauka po kategoriach, szybka powtórka i praca
                        na błędach wymagają{' '}
                        {canBuyAccess
                            ? 'aktywnej subskrypcji.'
                            : 'pełnego dostępu do teorii.'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground text-sm">
                        {canBuyAccess
                            ? 'Wybierz jeden z planów powyżej, aby odblokować pełną naukę teorii dla wybranej kategorii prawa jazdy.'
                            : 'Pełny dostęp otwiera szkoła jazdy, w której się szkolisz, ze swojego panelu.'}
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
