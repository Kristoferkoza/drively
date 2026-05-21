'use client';

import { SelectCard } from '@/components/SelectCard';
import { Badge } from '@/components/ui/badge';

import {
    LICENSE_CATEGORY_ICONS,
    type LicenseCategory,
    type LicenseCategoryCode,
} from '@/lib/category';
import { safeGet } from '@/utils/safeGet';

interface AvailableCategoriesProps {
    categories: LicenseCategory[];
    selectedCategory: LicenseCategoryCode | null;
    handleSelect: (name: LicenseCategoryCode) => void;
}

const statusLabel = (category: LicenseCategory) => {
    if (category.eligibility.canObtainLicense) return 'możesz uzyskać';
    if (category.eligibility.canStartCourse) return 'możesz zacząć kurs';
    if (category.eligibility.eligibleFrom) {
        return `od ${category.eligibility.eligibleFrom.toLocaleDateString('pl-PL')}`;
    }
    return 'uzupełnij datę urodzenia';
};

export const AvailableCategories = ({
    categories,
    handleSelect,
    selectedCategory,
}: AvailableCategoriesProps) => (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((category) => {
            const icon = safeGet(LICENSE_CATEGORY_ICONS, category.iconKey);
            if (!icon) return null;

            const disabled = !category.eligibility.canStartCourse;

            return (
                <SelectCard
                    key={category.uuid}
                    selected={selectedCategory === category.code}
                    accent="blue"
                    title={category.name}
                    description={category.description}
                    icon={icon}
                    disabled={disabled}
                    onSelect={() => {
                        if (!disabled) handleSelect(category.code);
                    }}
                    titleSuffix={
                        <div className="flex flex-wrap gap-1">
                            <Badge>od {category.eligibility.minAgeYears} lat</Badge>
                            <Badge variant={disabled ? 'default' : 'success'}>
                                {statusLabel(category)}
                            </Badge>
                        </div>
                    }
                />
            );
        })}
    </div>
);
