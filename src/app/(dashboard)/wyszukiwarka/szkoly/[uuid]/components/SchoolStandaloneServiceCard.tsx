'use client';

import { useMemo, useState } from 'react';

import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatMoney } from '@/lib/formatters/money';
import {
    getSchoolServiceCustomerPricing,
    getSchoolServiceFulfillmentLabel,
    getSchoolServiceTypeLabel,
    getSchoolServiceUnitPriceForQuantity,
} from '@/lib/school-services';

import type { PublicSchoolService } from '../lib/schemas';

interface SchoolStandaloneServiceCardProps {
    service: PublicSchoolService;
}

const getNormalizedQuantity = (
    value: number,
    service: Pick<PublicSchoolService, 'minQuantity' | 'maxQuantity'>,
): number => {
    if (!Number.isFinite(value)) return service.minQuantity;

    return Math.min(Math.max(value, service.minQuantity), service.maxQuantity);
};

export const SchoolStandaloneServiceCard = ({
    service,
}: SchoolStandaloneServiceCardProps) => {
    const [quantity, setQuantity] = useState(service.minQuantity);
    const quantityInputId = `service-${service.uuid}-quantity`;

    const customerPricing = useMemo(
        () => getSchoolServiceCustomerPricing(service),
        [service],
    );
    const unitPrice = useMemo(
        () =>
            getSchoolServiceUnitPriceForQuantity({
                basePrice: customerPricing.basePrice,
                discountRules: customerPricing.discountRules,
                quantity,
            }),
        [customerPricing, quantity],
    );
    const regularUnitPrice = useMemo(
        () =>
            getSchoolServiceUnitPriceForQuantity({
                basePrice: service.price,
                discountRules: service.discountRules,
                quantity,
            }),
        [service.discountRules, service.price, quantity],
    );
    const totalPrice = unitPrice * quantity;
    const hasQuantityDiscount = unitPrice < customerPricing.basePrice;
    const hasStudentPrice = customerPricing.usesStudentPricing;

    return (
        <Card className="border-border bg-card">
            <CardContent className="space-y-4 p-4">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-foreground font-bold">
                            {service.name}
                        </h3>
                        <Badge showIcon={false}>
                            {getSchoolServiceTypeLabel(service.serviceType)}
                        </Badge>
                        <Badge variant="pending">
                            {getSchoolServiceFulfillmentLabel(
                                service.fulfillmentType,
                            )}
                        </Badge>
                        {hasStudentPrice && (
                            <Badge variant="success" showIcon={false}>
                                cena kursanta
                            </Badge>
                        )}
                    </div>

                    {service.description && (
                        <p className="text-muted-foreground text-sm">
                            {service.description}
                        </p>
                    )}

                    {service.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {service.categories.map((category) => (
                                <Badge key={category} showIcon={false}>
                                    Kat. {category}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                    <div className="space-y-2">
                        <Label htmlFor={quantityInputId}>Ilość</Label>
                        <Input
                            id={quantityInputId}
                            type="number"
                            inputMode="numeric"
                            min={service.minQuantity}
                            max={service.maxQuantity}
                            value={quantity}
                            onChange={(event) =>
                                setQuantity(
                                    getNormalizedQuantity(
                                        event.currentTarget.valueAsNumber,
                                        service,
                                    ),
                                )
                            }
                        />
                        <p className="text-muted-foreground text-xs">
                            Od {service.minQuantity} do {service.maxQuantity}{' '}
                            {service.unitLabel}.
                        </p>
                    </div>

                    <div className="space-y-1 sm:text-right">
                        <p className="text-muted-foreground text-xs">
                            Cena jednostkowa
                        </p>
                        <p className="text-foreground text-lg font-bold">
                            {formatMoney(unitPrice)} / {service.unitLabel}
                        </p>
                        {hasStudentPrice && (
                            <p className="text-green-600 text-xs font-bold">
                                Dla kursantów tej szkoły. Standardowo{' '}
                                {formatMoney(regularUnitPrice)} /{' '}
                                {service.unitLabel}.
                            </p>
                        )}
                        {hasQuantityDiscount && (
                            <p className="text-muted-foreground text-xs">
                                Zamiast {formatMoney(customerPricing.basePrice)}
                                dzięki progowi ilościowemu.
                            </p>
                        )}
                        <p className="text-primary text-xl font-bold">
                            Razem {formatMoney(totalPrice)}
                        </p>
                    </div>
                </div>

                {customerPricing.discountRules.length > 0 && (
                    <div className="bg-muted/30 rounded-lg border p-3 text-xs">
                        <p className="text-foreground font-bold">
                            Progi ilościowe
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {customerPricing.discountRules.map((rule) => (
                                <Badge
                                    key={`${rule.minQuantity}-${rule.unitPrice}`}
                                    showIcon={false}
                                >
                                    od {rule.minQuantity} {service.unitLabel}:{' '}
                                    {formatMoney(rule.unitPrice)}
                                </Badge>
                            ))}
                        </div>
                    </div>
                )}

                <PaymentCheckoutButton
                    sourceType="school_service"
                    sourceUuid={service.uuid}
                    quantity={quantity}
                    className="w-full"
                    errorMessage="Nie udało się rozpocząć płatności za usługę."
                >
                    Kup usługę
                </PaymentCheckoutButton>
            </CardContent>
        </Card>
    );
};
