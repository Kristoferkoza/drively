'use client';

import { SelectCard } from '@/components/SelectCard';
import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import {
    LICENSE_CATEGORY_ICONS,
    getLicenseEligibilityUnavailableReason,
    type LicenseCategory,
    type LicenseCategoryCode,
} from '@/lib/category';
import { safeGet } from '@/utils/safeGet';

interface AvailableCategoriesProps {
    categories: LicenseCategory[];
    selectedCategory: LicenseCategoryCode | null;
    handleSelect: (name: LicenseCategoryCode) => void;
}

const getUnavailableReason = (category: LicenseCategory): string =>
    getLicenseEligibilityUnavailableReason(category.eligibility, { category });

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

            if (!disabled) {
                return (
                    <SelectCard
                        key={category.uuid}
                        selected={selectedCategory === category.code}
                        accent="blue"
                        title={category.name}
                        description={category.description}
                        icon={icon}
                        onSelect={() => handleSelect(category.code)}
                        titleSuffix={
                            <Badge>
                                od {category.eligibility.minAgeYears} lat
                            </Badge>
                        }
                    />
                );
            }

            const unavailableReason = getUnavailableReason(category);

            return (
                <Tooltip key={category.uuid}>
                    <TooltipTrigger asChild>
                        <SelectCard
                            selected={selectedCategory === category.code}
                            accent="blue"
                            title={category.name}
                            description={category.description}
                            icon={icon}
                            disabled
                            focusableDisabled
                            ariaLabel={`${category.name}. ${unavailableReason}`}
                            titleSuffix={
                                <Badge>
                                    od {category.eligibility.minAgeYears} lat
                                </Badge>
                            }
                        />
                    </TooltipTrigger>

                    <TooltipContent className="max-w-xs">
                        <p>{unavailableReason}</p>
                    </TooltipContent>
                </Tooltip>
            );
        })}
    </div>
);
