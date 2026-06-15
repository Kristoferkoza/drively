'use client';

import { useEffect, useState } from 'react';

import { Check, Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';

import {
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
    const unitLabel = extra.unitLabel || 'szt.';
    const isQuantitySelectable = isCourseExtraQuantitySelectable(extra);
    const canIncrease =
        isQuantitySelectable && selectedQuantity < extra.maxQuantity;
    const [quantityInputValue, setQuantityInputValue] = useState(
        String(selectedQuantity),
    );

    useEffect(() => {
        setQuantityInputValue(String(selectedQuantity));
    }, [selectedQuantity]);

    const select = () => {
        onChangeQuantity(isSelected ? 0 : extra.minQuantity);
    };

    const decrease = () => {
        if (selectedQuantity <= extra.minQuantity) {
            onChangeQuantity(0);
            return;
        }

        onChangeQuantity(selectedQuantity - 1);
    };

    const increase = () => {
        if (!isSelected) {
            onChangeQuantity(extra.minQuantity);
            return;
        }

        if (canIncrease) {
            onChangeQuantity(selectedQuantity + 1);
        }
    };

    const updateQuantityInput = (value: string) => {
        setQuantityInputValue(value);

        if (value.trim() === '') return;

        const nextQuantity = Number(value);
        if (!Number.isFinite(nextQuantity)) return;

        onChangeQuantity(normalizeCourseExtraQuantity(extra, nextQuantity));
    };

    const commitQuantityInput = () => {
        const nextQuantity = Number(quantityInputValue);
        onChangeQuantity(normalizeCourseExtraQuantity(extra, nextQuantity));
    };

    return (
        <div
            className={cn(
                'rounded-2xl p-4 transition border ',
                isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30',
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
                        {isQuantitySelectable && (
                            <p className="text-muted-foreground text-xs">
                                Od {extra.minQuantity} do {extra.maxQuantity}{' '}
                                {unitLabel}
                            </p>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <span className="text-primary font-bold whitespace-nowrap">
                            +
                            {formatMoney(isSelected ? totalPrice : extra.price)}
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
                                <Check
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Plus
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            )}
                        </div>
                    </div>
                </div>
            </button>

            {isQuantitySelectable && isSelected && (
                <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 pt-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="circle"
                        className="size-8"
                        onClick={decrease}
                        aria-label="Zmniejsz liczbę dodatków"
                    >
                        <Minus className="size-3.5" aria-hidden="true" />
                    </Button>

                    <Input
                        type="number"
                        min={extra.minQuantity}
                        max={extra.maxQuantity}
                        step={1}
                        value={quantityInputValue}
                        onChange={(event) =>
                            updateQuantityInput(event.currentTarget.value)
                        }
                        onBlur={commitQuantityInput}
                        aria-label={`Liczba dodatków: ${extra.name}`}
                        className={cn(
                            'h-8 w-16 [appearance:textfield] px-2 text-center font-bold',
                            '[&::-webkit-inner-spin-button]:appearance-none',
                            '[&::-webkit-outer-spin-button]:appearance-none',
                        )}
                    />

                    <Button
                        type="button"
                        variant="outline"
                        size="circle"
                        className="size-8"
                        onClick={increase}
                        disabled={!canIncrease}
                        aria-label="Zwiększ liczbę dodatków"
                    >
                        <Plus className="size-3.5" aria-hidden="true" />
                    </Button>
                </div>
            )}
        </div>
    );
};
