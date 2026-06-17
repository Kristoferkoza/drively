'use client';

import { useMemo, useState } from 'react';

import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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

interface SchoolStandaloneServicesCardProps {
    services: PublicSchoolService[];
}

interface SelectedServiceSummary {
    service: PublicSchoolService;
    quantity: number;
    unitPrice: number;
    regularUnitPrice: number;
    totalPrice: number;
    hasStudentPrice: boolean;
    hasQuantityDiscount: boolean;
}

type QuantityByServiceUuid = Record<string, number>;

const getInitialQuantities = (
    services: PublicSchoolService[],
): QuantityByServiceUuid =>
    services.reduce<QuantityByServiceUuid>((quantities, service) => {
        quantities[service.uuid] = service.minQuantity;
        return quantities;
    }, {});

const getNormalizedQuantity = (
    value: number,
    service: Pick<PublicSchoolService, 'minQuantity' | 'maxQuantity'>,
): number => {
    if (!Number.isFinite(value)) return service.minQuantity;

    return Math.min(Math.max(value, service.minQuantity), service.maxQuantity);
};

const getSelectedServiceSummary = (
    service: PublicSchoolService,
    quantity: number,
): SelectedServiceSummary => {
    const customerPricing = getSchoolServiceCustomerPricing(service);
    const unitPrice = getSchoolServiceUnitPriceForQuantity({
        basePrice: customerPricing.basePrice,
        discountRules: customerPricing.discountRules,
        quantity,
    });
    const regularUnitPrice = getSchoolServiceUnitPriceForQuantity({
        basePrice: service.price,
        discountRules: service.discountRules,
        quantity,
    });

    return {
        service,
        quantity,
        unitPrice,
        regularUnitPrice,
        totalPrice: unitPrice * quantity,
        hasStudentPrice: customerPricing.usesStudentPricing,
        hasQuantityDiscount: unitPrice < customerPricing.basePrice,
    };
};

export const SchoolStandaloneServicesCard = ({
    services,
}: SchoolStandaloneServicesCardProps) => {
    const [selectedServiceUuids, setSelectedServiceUuids] = useState<string[]>(
        [],
    );
    const [quantities, setQuantities] = useState<QuantityByServiceUuid>(() =>
        getInitialQuantities(services),
    );

    const selectedServices = useMemo(
        () =>
            services
                .filter((service) => selectedServiceUuids.includes(service.uuid))
                .map((service) =>
                    getSelectedServiceSummary(
                        service,
                        quantities[service.uuid] ?? service.minQuantity,
                    ),
                ),
        [quantities, selectedServiceUuids, services],
    );
    const selectedTotalPrice = selectedServices.reduce(
        (total, selectedService) => total + selectedService.totalPrice,
        0,
    );
    const checkoutItems = selectedServices.map((selectedService) => ({
        serviceUuid: selectedService.service.uuid,
        quantity: selectedService.quantity,
    }));

    if (services.length === 0) return null;

    const updateSelectedService = (serviceUuid: string, selected: boolean) => {
        setSelectedServiceUuids((currentServiceUuids) => {
            if (selected) {
                if (currentServiceUuids.includes(serviceUuid))
                    return currentServiceUuids;

                return [...currentServiceUuids, serviceUuid];
            }

            return currentServiceUuids.filter(
                (currentServiceUuid) => currentServiceUuid !== serviceUuid,
            );
        });
    };

    const updateQuantity = (service: PublicSchoolService, value: number) => {
        setQuantities((currentQuantities) => ({
            ...currentQuantities,
            [service.uuid]: getNormalizedQuantity(value, service),
        }));
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Usługi dodatkowe</CardTitle>
                <CardDescription>
                    Dodaj do koszyka jazdy doszkalające, podstawienie pojazdu,
                    badania albo inne usługi szkoły i opłać je jedną płatnością.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="divide-border rounded-xl border">
                    {services.map((service) => {
                        const selected = selectedServiceUuids.includes(
                            service.uuid,
                        );
                        const quantity =
                            quantities[service.uuid] ?? service.minQuantity;
                        const summary = getSelectedServiceSummary(
                            service,
                            quantity,
                        );
                        const quantityInputId = `service-${service.uuid}-quantity`;
                        const selectionInputId = `service-${service.uuid}-selected`;

                        return (
                            <div
                                key={service.uuid}
                                className="space-y-3 border-b p-4 last:border-b-0"
                            >
                                <div className="flex gap-3">
                                    <Checkbox
                                        id={selectionInputId}
                                        checked={selected}
                                        onCheckedChange={(checked) =>
                                            updateSelectedService(
                                                service.uuid,
                                                checked === true,
                                            )
                                        }
                                    />
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Label
                                                htmlFor={selectionInputId}
                                                className="text-foreground cursor-pointer font-bold"
                                            >
                                                {service.name}
                                            </Label>
                                            <Badge showIcon={false}>
                                                {getSchoolServiceTypeLabel(
                                                    service.serviceType,
                                                )}
                                            </Badge>
                                            <Badge variant="pending">
                                                {getSchoolServiceFulfillmentLabel(
                                                    service.fulfillmentType,
                                                )}
                                            </Badge>
                                            {summary.hasStudentPrice && (
                                                <Badge
                                                    variant="success"
                                                    showIcon={false}
                                                >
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
                                                {service.categories.map(
                                                    (category) => (
                                                        <Badge
                                                            key={category}
                                                            showIcon={false}
                                                        >
                                                            Kat. {category}
                                                        </Badge>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-3 pl-7 sm:grid-cols-[minmax(0,13rem)_1fr] sm:items-end">
                                    <div className="space-y-2">
                                        <Label htmlFor={quantityInputId}>
                                            Ilość
                                        </Label>
                                        <Input
                                            id={quantityInputId}
                                            type="number"
                                            inputMode="numeric"
                                            min={service.minQuantity}
                                            max={service.maxQuantity}
                                            value={quantity}
                                            disabled={!selected}
                                            onChange={(event) =>
                                                updateQuantity(
                                                    service,
                                                    event.currentTarget
                                                        .valueAsNumber,
                                                )
                                            }
                                        />
                                        <p className="text-muted-foreground text-xs">
                                            Od {service.minQuantity} do{' '}
                                            {service.maxQuantity}{' '}
                                            {service.unitLabel}.
                                        </p>
                                    </div>

                                    <div className="space-y-1 sm:text-right">
                                        <p className="text-foreground font-bold">
                                            {formatMoney(summary.unitPrice)} /{' '}
                                            {service.unitLabel}
                                        </p>
                                        {summary.hasStudentPrice && (
                                            <p className="text-green-600 text-xs font-bold">
                                                Dla kursantów tej szkoły.
                                                Standardowo{' '}
                                                {formatMoney(
                                                    summary.regularUnitPrice,
                                                )}{' '}
                                                / {service.unitLabel}.
                                            </p>
                                        )}
                                        {summary.hasQuantityDiscount && (
                                            <p className="text-muted-foreground text-xs">
                                                Uwzględniono próg ilościowy dla{' '}
                                                {quantity} {service.unitLabel}.
                                            </p>
                                        )}
                                        <p className="text-primary text-lg font-bold">
                                            {selected
                                                ? `Razem ${formatMoney(summary.totalPrice)}`
                                                : 'Zaznacz, aby dodać'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="bg-muted/30 space-y-3 rounded-xl border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-foreground font-bold">
                                Podsumowanie usług
                            </p>
                            <p className="text-muted-foreground text-sm">
                                {selectedServices.length > 0
                                    ? `${selectedServices.length} wybranych usług w jednej płatności.`
                                    : 'Zaznacz usługi, które chcesz kupić.'}
                            </p>
                        </div>
                        <p className="text-primary text-2xl font-bold">
                            {formatMoney(selectedTotalPrice)}
                        </p>
                    </div>

                    {selectedServices.length > 0 && (
                        <div className="space-y-1 text-sm">
                            {selectedServices.map((selectedService) => (
                                <div
                                    key={selectedService.service.uuid}
                                    className="text-muted-foreground flex justify-between gap-3"
                                >
                                    <span>
                                        {selectedService.service.name} x{' '}
                                        {selectedService.quantity}{' '}
                                        {selectedService.service.unitLabel}
                                    </span>
                                    <span className="text-foreground font-bold">
                                        {formatMoney(
                                            selectedService.totalPrice,
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    <PaymentCheckoutButton
                        sourceType="school_service"
                        schoolServiceItems={checkoutItems}
                        className="w-full"
                        disabled={selectedServices.length === 0}
                        errorMessage="Nie udało się rozpocząć płatności za usługi."
                    >
                        Przejdź do płatności
                    </PaymentCheckoutButton>
                </div>
            </CardContent>
        </Card>
    );
};
