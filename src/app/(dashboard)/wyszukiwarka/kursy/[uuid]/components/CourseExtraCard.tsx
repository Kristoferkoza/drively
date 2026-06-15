import { Check, Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';

import {
    getCourseExtraQuantityStep,
    getCourseExtraUnitPrice,
    isCourseExtraQuantitySelectable,
    normalizeCourseExtraQuantity,
} from '../lib/course-extra-selection';
import type { CourseExtra } from '../lib/schemas';

interface CourseExtraCardProps {
    extra: CourseExtra;
    quantity: number;
    onChangeQuantity: (quantity: number) => void;
}

export const CourseExtraCard = ({
    extra,
    quantity,
    onChangeQuantity,
}: CourseExtraCardProps) => {
    const isSelected = quantity > 0;
    const selectedQuantity = isSelected
        ? normalizeCourseExtraQuantity(extra, quantity)
        : extra.minQuantity;
    const unitPrice = getCourseExtraUnitPrice(extra, selectedQuantity);
    const totalPrice = unitPrice * selectedQuantity;
    const quantityStep = getCourseExtraQuantityStep(extra);
    const unitLabel = extra.unitLabel || 'szt.';
    const isQuantitySelectable = isCourseExtraQuantitySelectable(extra);
    const canIncrease =
        isQuantitySelectable && selectedQuantity + quantityStep <= extra.maxQuantity;

    const select = () => {
        onChangeQuantity(isSelected ? 0 : extra.minQuantity);
    };

    const decrease = () => {
        if (selectedQuantity <= extra.minQuantity) {
            onChangeQuantity(0);
            return;
        }

        onChangeQuantity(selectedQuantity - quantityStep);
    };

    const increase = () => {
        if (!isSelected) {
            onChangeQuantity(extra.minQuantity);
            return;
        }

        if (canIncrease) {
            onChangeQuantity(selectedQuantity + quantityStep);
        }
    };

    return (
        <div
            className={cn(
                'rounded-2xl p-4 transition',
                isSelected ? 'bg-primary/5 ring-1 ring-primary/30' : 'bg-muted/30',
            )}
        >
            <button
                type="button"
                onClick={select}
                aria-pressed={isSelected}
                className="focus-ring w-full rounded-xl text-left"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <strong>{extra.name}</strong>
                        <p className="text-muted-foreground text-sm">
                            {extra.description}
                        </p>
                        {isQuantitySelectable ? (
                            <p className="text-muted-foreground text-xs">
                                Od {extra.minQuantity} do {extra.maxQuantity}{' '}
                                {unitLabel}
                            </p>
                        ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <span className="text-primary font-bold whitespace-nowrap">
                            +{formatMoney(isSelected ? totalPrice : extra.price)}
                        </span>

                        <div
                            className={cn(
                                'flex size-6 items-center justify-center rounded-full transition-colors',
                                isSelected
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-background text-muted-foreground',
                            )}
                            aria-hidden="true"
                        >
                            {isSelected ? (
                                <Check className="size-4 shrink-0" aria-hidden="true" />
                            ) : (
                                <Plus className="size-4 shrink-0" aria-hidden="true" />
                            )}
                        </div>
                    </div>
                </div>
            </button>

            {isQuantitySelectable && isSelected ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-muted-foreground text-sm">
                        {formatMoney(unitPrice)} / {unitLabel}
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="circle"
                            onClick={decrease}
                            aria-label="Zmniejsz liczbę dodatków"
                        >
                            <Minus className="size-4" aria-hidden="true" />
                        </Button>

                        <span className="min-w-10 text-center font-bold">
                            {selectedQuantity}
                        </span>

                        <Button
                            type="button"
                            variant="outline"
                            size="circle"
                            onClick={increase}
                            disabled={!canIncrease}
                            aria-label="Zwiększ liczbę dodatków"
                        >
                            <Plus className="size-4" aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            ) : null}
        </div>
    );
};
