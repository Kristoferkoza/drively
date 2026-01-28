'use client';

import { SelectCard } from '@/components/SelectCard';
import { Badge } from '@/components/ui/badge';

import type { LicenseCategoryCode } from '@/lib/category';
import {
    LICENSE_CATEGORY_ICONS,
    licenseCategories,
} from '@/lib/category/constants';
import { safeGet } from '@/utils/safeGet';

interface AvailableCategoriesProps {
    selectedCategory: LicenseCategoryCode | null;
    handleSelect: (name: LicenseCategoryCode) => void;
}

export const AvailableCategories = ({
    handleSelect,
    selectedCategory,
}: AvailableCategoriesProps) => (
    <div className="space-y-2">
        {licenseCategories.map(
            ({ uuid, name, description, iconKey, minAge }) => {
                const Icon = safeGet(LICENSE_CATEGORY_ICONS, iconKey);
                if (!Icon) return null;

                return (
                    <SelectCard
                        key={uuid}
                        selected={selectedCategory === name}
                        accent="primary"
                        title={name}
                        description={description}
                        icon={Icon}
                        onSelect={() => handleSelect(name)}
                        titleSuffix={<Badge>od {minAge} lat</Badge>}
                    />
                );
            },
        )}
    </div>
);
