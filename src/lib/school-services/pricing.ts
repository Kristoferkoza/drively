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
