'use client';

import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import {
    getLicenseEligibilityUnavailableReason,
    type LicenseCategoryCode,
    type LicenseEligibility,
} from '@/lib/category';
import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

interface CategoryFilterProps {
    groupId: string;
    categories: LicenseCategoryCode[];
    categoryRequirements: Partial<
        Record<LicenseCategoryCode, LicenseEligibility>
    >;
    selectedCategory: LicenseCategoryCode | null;
    onChangeCategory: (category: LicenseCategoryCode | null) => void;
}

export const CategoryFilter = ({
    groupId,
    categories,
    categoryRequirements,
    selectedCategory,
    onChangeCategory,
}: CategoryFilterProps) => (
    <fieldset className="space-y-2">
        <legend className="text-muted-foreground text-sm" id={groupId}>
            Wybierz kategorię
        </legend>

        <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-labelledby={groupId}
        >
            <Button
                type="button"
                variant={selectedCategory === null ? 'default' : 'outline'}
                size="xs"
                aria-pressed={selectedCategory === null}
                onClick={() => onChangeCategory(null)}
                className={cn(selectedCategory === null && 'font-bold')}
            >
                Wszystkie
            </Button>

            {categories.map((cat) => {
                const requirements = safeGet(categoryRequirements, cat);
                const isActive = selectedCategory === cat;
                const disabled = requirements
                    ? !requirements.canStartCourse
                    : false;

                const button = (
                    <Button
                        key={cat}
                        type="button"
                        variant={isActive ? 'default' : 'outline'}
                        size="xs"
                        aria-pressed={isActive}
                        aria-disabled={disabled}
                        onClick={() => {
                            if (disabled) return;
                            onChangeCategory(cat);
                        }}
                        className={cn(
                            isActive && 'font-bold',
                            disabled && 'cursor-not-allowed opacity-60',
                        )}
                    >
                        Kat. {cat}
                    </Button>
                );

                if (!disabled || !requirements) return button;

                return (
                    <Tooltip key={cat}>
                        <TooltipTrigger asChild>{button}</TooltipTrigger>

                        <TooltipContent className="max-w-xs">
                            <p>
                                {getLicenseEligibilityUnavailableReason(
                                    requirements,
                                )}
                            </p>
                        </TooltipContent>
                    </Tooltip>
                );
            })}
        </div>
    </fieldset>
);
