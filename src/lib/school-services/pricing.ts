interface SchoolServiceDiscountRuleLike {
    minQuantity: number;
    unitPrice: number;
}

export const getSchoolServiceUnitPriceForQuantity = ({
    basePrice,
    discountRules,
    quantity,
}: {
    basePrice: number;
    discountRules: SchoolServiceDiscountRuleLike[];
    quantity: number;
}): number => {
    const matchingRule = [...discountRules]
        .sort((first, second) => second.minQuantity - first.minQuantity)
        .find((rule) => quantity >= rule.minQuantity);

    return matchingRule?.unitPrice ?? basePrice;
};

interface SchoolServiceCustomerPricingLike {
    price: number;
    discountRules: SchoolServiceDiscountRuleLike[];
    studentPrice?: number | null;
    studentDiscountRules?: SchoolServiceDiscountRuleLike[];
    usesStudentPricing?: boolean;
}

export const getSchoolServiceCustomerPricing = (
    service: SchoolServiceCustomerPricingLike,
): {
    basePrice: number;
    discountRules: SchoolServiceDiscountRuleLike[];
    usesStudentPricing: boolean;
} => {
    const usesStudentPricing =
        service.usesStudentPricing === true && service.studentPrice != null;

    return {
        basePrice: usesStudentPricing
            ? (service.studentPrice ?? service.price)
            : service.price,
        discountRules: usesStudentPricing
            ? (service.studentDiscountRules ?? [])
            : service.discountRules,
        usesStudentPricing,
    };
};
