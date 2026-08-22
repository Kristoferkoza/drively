import type { PublicSchoolService } from '@/components/school-profile/schemas';

import {
    getSchoolServiceCustomerPricing,
    getSchoolServiceUnitPriceForQuantity,
} from '@/lib/school-services';

import type {
    SelectedStandaloneServiceSummary,
    StandaloneServiceQuantities,
} from './types';

export const getInitialStandaloneServiceQuantities = (
    services: PublicSchoolService[],
): StandaloneServiceQuantities =>
    services.reduce<StandaloneServiceQuantities>((quantities, service) => {
        quantities[service.uuid] = service.minQuantity;
        return quantities;
    }, {});

export const getNormalizedStandaloneServiceQuantity = (
    value: number,
    service: Pick<PublicSchoolService, 'minQuantity' | 'maxQuantity'>,
): number => {
    if (!Number.isFinite(value)) return service.minQuantity;

    return Math.min(Math.max(value, service.minQuantity), service.maxQuantity);
};

export const getStandaloneServiceSummary = (
    service: PublicSchoolService,
    quantity: number,
): SelectedStandaloneServiceSummary => {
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
