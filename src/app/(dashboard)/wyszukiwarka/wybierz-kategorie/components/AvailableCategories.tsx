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
    type LicenseCategory,
    type LicenseCategoryCode,
} from '@/lib/category';
import { safeGet } from '@/utils/safeGet';

interface AvailableCategoriesProps {
    categories: LicenseCategory[];
    selectedCategory: LicenseCategoryCode | null;
    handleSelect: (name: LicenseCategoryCode) => void;
}

const formatDate = (date: Date) => date.toLocaleDateString('pl-PL');

const getUnavailableReason = (category: LicenseCategory): string => {
    const { eligibility } = category;

    if (eligibility.status === 'MISSING_BIRTH_DATE') {
        return 'Uzupełnij datę urodzenia w profilu, żeby sprawdzić, kiedy możesz rozpocząć kurs dla tej kategorii.';
    }

    if (eligibility.status === 'REQUIRES_EXISTING_LICENSE') {
        const requiredCategory = eligibility.requiresExistingLicenseCategory;
        const years = category.existingLicenseMinYears;

        if (requiredCategory && years) {
            return `Ta kategoria wymaga posiadania prawa jazdy kat. ${requiredCategory} od co najmniej ${years} lat.`;
        }

        if (requiredCategory) {
            return `Ta kategoria wymaga wcześniejszego posiadania prawa jazdy kat. ${requiredCategory}.`;
        }
    }

    if (eligibility.eligibleFrom) {
        return `Kurs dla tej kategorii możesz rozpocząć najwcześniej ${formatDate(eligibility.eligibleFrom)}.`;
    }

    return 'Nie spełniasz jeszcze wymagań formalnych dla tej kategorii prawa jazdy.';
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
