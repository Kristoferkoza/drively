'use client';

import { useEffect, useState } from 'react';

import { Check, Minus, Plus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';
import {
    getSchoolServiceFulfillmentLabel,
    getSchoolServiceTypeLabel,
} from '@/lib/school-services';

import {
    getCourseServiceAddonUnitPrice,
    isCourseServiceAddonQuantitySelectable,
    normalizeCourseServiceAddonQuantity,
} from '../lib/course-service-addon-selection';
import type { CourseServiceAddon } from '../lib/schemas';

interface CourseServiceAddonCardProps {
    addon: CourseServiceAddon;
    quantity: number;
    onChangeQuantity: (quantity: number) => void;
}

export const CourseServiceAddonCard = ({
    addon,
    quantity,
    onChangeQuantity,
}: CourseServiceAddonCardProps) => {
    const isSelected = quantity > 0;
    const selectedQuantity = isSelected
        ? normalizeCourseServiceAddonQuantity(addon, quantity)
        : addon.minQuantity;
    const unitPrice = getCourseServiceAddonUnitPrice(addon, selectedQuantity);
    const totalPrice = unitPrice * selectedQuantity;
    const displayPrice = isSelected ? totalPrice : addon.price;
    const isFree = displayPrice === 0;
    const unitLabel = addon.unitLabel || 'szt.';
    const isQuantitySelectable = isCourseServiceAddonQuantitySelectable(addon);
    const canIncrease =
        isQuantitySelectable && selectedQuantity < addon.maxQuantity;
    const hasQuantityDiscount = isSelected && unitPrice < addon.price;
    const [quantityInputValue, setQuantityInputValue] = useState(
        String(selectedQuantity),
    );

    useEffect(() => {
        setQuantityInputValue(String(selectedQuantity));
    }, [selectedQuantity]);

    const select = () => {
        onChangeQuantity(isSelected ? 0 : addon.minQuantity);
    };

    const decrease = () => {
        if (selectedQuantity <= addon.minQuantity) {
            onChangeQuantity(0);
            return;
        }

        onChangeQuantity(selectedQuantity - 1);
    };

    const increase = () => {
        if (!isSelected) {
            onChangeQuantity(addon.minQuantity);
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

        onChangeQuantity(
            normalizeCourseServiceAddonQuantity(addon, nextQuantity),
        );
    };

    const commitQuantityInput = () => {
        const nextQuantity = Number(quantityInputValue);
        onChangeQuantity(
            normalizeCourseServiceAddonQuantity(addon, nextQuantity),
        );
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
                    <div className="space-y-2">
                        <div className="space-y-1">
                            <strong>{addon.name}</strong>
                            {addon.description && (
                                <p className="text-muted-foreground text-sm">
                                    {addon.description}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            <Badge showIcon={false}>
                                {getSchoolServiceTypeLabel(addon.serviceType)}
                            </Badge>
                            <Badge variant="pending">
                                {getSchoolServiceFulfillmentLabel(
                                    addon.fulfillmentType,
                                )}
                            </Badge>
                            {addon.categories.map((category) => (
                                <Badge key={category} showIcon={false}>
                                    Kat. {category}
                                </Badge>
                            ))}
                        </div>

                        {isQuantitySelectable && (
                            <p className="text-muted-foreground text-xs">
                                Od {addon.minQuantity} do {addon.maxQuantity}{' '}
                                {unitLabel}
                            </p>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <span
                            className={
                                isFree
                                    ? 'text-green-600 font-bold whitespace-nowrap'
                                    : 'text-primary font-bold whitespace-nowrap'
                            }
                        >
                            {isFree
                                ? 'darmowe'
                                : `+${formatMoney(displayPrice)}`}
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

            {hasQuantityDiscount && (
                <p className="text-muted-foreground mt-3 text-xs">
                    Cena jednostkowa spadła do {formatMoney(unitPrice)} dzięki
                    progowi ilościowemu.
                </p>
            )}

            {isQuantitySelectable && isSelected && (
                <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 pt-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="circle"
                        className="size-8"
                        onClick={decrease}
                        aria-label="Zmniejsz liczbę usług"
                    >
                        <Minus className="size-3.5" aria-hidden="true" />
                    </Button>

                    <Input
                        type="number"
                        min={addon.minQuantity}
                        max={addon.maxQuantity}
                        step={1}
                        value={quantityInputValue}
                        onChange={(event) =>
                            updateQuantityInput(event.currentTarget.value)
                        }
                        onBlur={commitQuantityInput}
                        aria-label={`Liczba usług: ${addon.name}`}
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
                        aria-label="Zwiększ liczbę usług"
                    >
                        <Plus className="size-3.5" aria-hidden="true" />
                    </Button>
                </div>
            )}
        </div>
    );
};
