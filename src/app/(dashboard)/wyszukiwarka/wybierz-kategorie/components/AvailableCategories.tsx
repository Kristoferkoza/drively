'use client'

import { SelectCard } from '@/components/SelectCard';
import { Badge } from '@/components/ui/badge';

import { safeGet } from '@/utils/safeGet';

import { LICENSE_CATEGORY_ICONS, licenseCategories } from '../lib/constants';

interface AvailableCategoriesProps {
    selectedCategory: string | null;
    handleSelect: (id: string) => void;
}

export const AvailableCategories = ({
    handleSelect,
    selectedCategory,
}: AvailableCategoriesProps) => (
    <div className="space-y-2">
        {licenseCategories.map(({ id, name, description, iconKey, minAge }) => {
            const Icon = safeGet(LICENSE_CATEGORY_ICONS, iconKey);
            if (!Icon) return null;

            return (
                <SelectCard
                    key={id}
                    selected={selectedCategory === id}
                    accent="primary"
                    title={name}
                    description={description}
                    icon={Icon}
                    onSelect={() => handleSelect(id)}
                    titleSuffix={<Badge>od {minAge} lat</Badge>}
                />
            );
        })}
    </div>
);
