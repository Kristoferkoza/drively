'use client';

import { SelectCard } from '@/components/SelectCard';
import { Badge } from '@/components/ui/badge';

import type { LicenseCategoryCode } from '@/lib/category';
import {
    LICENSE_CATEGORY_ICONS,
    licenseCategories,
} from '@/lib/category/constants';
import { safeGet } from '@/utils/safeGet';

import { isEligibleForCategory } from '../lib/utils';

interface AvailableCategoriesProps {
    selectedCategory: LicenseCategoryCode | null;
    dateOfBirth: Date;
    handleSelect: (name: LicenseCategoryCode) => void;
}

export const AvailableCategories = ({
    handleSelect,
    selectedCategory,
    dateOfBirth,
}: AvailableCategoriesProps) => (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {licenseCategories.map(
            ({ uuid, name, description, iconKey, minAge }) => {
                const icon = safeGet(LICENSE_CATEGORY_ICONS, iconKey);
                if (!icon) return null;

                const disabled = !isEligibleForCategory(dateOfBirth, minAge);

                return (
                    <SelectCard
                        key={uuid}
                        selected={selectedCategory === name}
                        accent="primary"
                        title={name}
                        description={description}
                        icon={icon}
                        disabled={disabled}
                        onSelect={() => {
                            if (!disabled) handleSelect(name);
                        }}
                        titleSuffix={<Badge>od {minAge} lat</Badge>}
                    />
                );
            },
        )}
    </div>
);
