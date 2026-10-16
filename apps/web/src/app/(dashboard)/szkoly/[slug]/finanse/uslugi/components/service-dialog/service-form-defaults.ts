import type {
    SchoolService,
    SchoolServiceFormData,
    SchoolServiceFormInput,
} from '../../lib/schemas';

export const toSchoolServiceDiscountRule = (
    rule?: SchoolService['courseAddonDiscountRules'][number],
): SchoolServiceFormData['courseAddonDiscountRules'][number] => ({
    minQuantity: rule?.minQuantity ?? 2,
    unitPrice: rule?.unitPrice ?? 0,
});

export const getSchoolServiceDefaultFormValues = (
    schoolSlug: string,
    service?: SchoolService,
): SchoolServiceFormInput => ({
    schoolSlug,
    serviceUuid: service?.uuid,
    name: service?.name ?? '',
    description: service?.description ?? '',
    serviceType: service?.serviceType ?? 'OTHER',
    fulfillmentType: service?.fulfillmentType ?? 'MANUAL_FULFILLMENT',
    categories: service?.categories ?? [],
    courseAddonPrice: service?.courseAddonPrice ?? 0,
    standalonePrice: service?.standalonePrice ?? 0,
    unitLabel: service?.unitLabel ?? 'szt.',
    minQuantity: service?.minQuantity ?? 1,
    maxQuantity: service?.maxQuantity ?? 1,
    courseAddonDiscountRules:
        service?.courseAddonDiscountRules.map(toSchoolServiceDiscountRule) ??
        [],
    standaloneDiscountRules:
        service?.standaloneDiscountRules.map(toSchoolServiceDiscountRule) ?? [],
    availableAsCourseAddon: service?.availableAsCourseAddon ?? false,
    availableStandalone: service?.availableStandalone ?? true,
    isActive: service?.isActive ?? true,
    sortOrder: service?.sortOrder ?? 0,
    expectedUpdatedAt: service?.updatedAt,
});
