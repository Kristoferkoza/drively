import { LockKeyhole } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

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

export const TheoryCategoriesSection = async ({
    modules,
    licenseCategoryCode,
    hasTheoryAccess,
}: TheoryCategoriesSectionProps) => {
    const t = await getTranslations('theory.categories');

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <SectionHeader label={t('title')} />
                {!hasTheoryAccess && (
                    <Badge variant="secondary">{t('subscriptionBadge')}</Badge>
                )}
            </div>

            {!hasTheoryAccess ? (
                <Card>
                    <CardHeader className="gap-1">
                        <CardTitle>
                            <IconText icon={LockKeyhole} iconTone="primary">
                                {t('lockedTitle')}
                            </IconText>
                        </CardTitle>
                        <CardDescription>
                            {t('lockedDescription')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            {t('lockedCopy')}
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
                        {t('loadError')}
                    </p>
                </div>
            )}
        </div>
    );
};
