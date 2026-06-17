import type { BadgeVariant } from '@/components/ui/badge';
import type { SelectOption } from '@/components/select';

import {
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
    SCHOOL_SERVICE_TYPE_OPTIONS,
    type SchoolServiceFulfillmentType,
    type SchoolServiceType,
} from '@/lib/school-services';

import type {
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
} from './schemas';

export const schoolServiceOrderStatusOptions: SelectOption[] = [
    { value: 'PAID', label: 'Opłacone' },
    { value: 'CANCELLED', label: 'Anulowane' },
    { value: 'REFUNDED', label: 'Zwrócone' },
];

export const schoolServiceOrderFulfillmentStatusOptions: SelectOption[] = [
    { value: 'PENDING', label: 'Do realizacji' },
    { value: 'IN_PROGRESS', label: 'W realizacji' },
    { value: 'COMPLETED', label: 'Zrealizowane' },
    { value: 'CANCELLED', label: 'Anulowane' },
];

export const schoolServiceOrderServiceTypeOptions: SelectOption[] = [
    ...SCHOOL_SERVICE_TYPE_OPTIONS,
];

export const schoolServiceOrderFulfillmentTypeOptions: SelectOption[] = [
    ...SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
];

const getOptionLabel = <TValue extends string>(
    options: readonly SelectOption[],
    value: TValue,
): string => options.find((option) => option.value === value)?.label ?? value;

export const getSchoolServiceOrderStatusLabel = (
    status: SchoolServiceOrderStatus,
): string => getOptionLabel(schoolServiceOrderStatusOptions, status);

export const getSchoolServiceOrderFulfillmentStatusLabel = (
    status: SchoolServiceOrderFulfillmentStatus,
): string => getOptionLabel(schoolServiceOrderFulfillmentStatusOptions, status);

export const getSchoolServiceOrderStatusVariant = (
    status: SchoolServiceOrderStatus,
): BadgeVariant => {
    if (status === 'PAID') return 'success';
    if (status === 'REFUNDED') return 'warning';
    return 'destructive';
};

export const getSchoolServiceOrderFulfillmentStatusVariant = (
    status: SchoolServiceOrderFulfillmentStatus,
): BadgeVariant => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'IN_PROGRESS') return 'warning';
    if (status === 'CANCELLED') return 'destructive';
    return 'pending';
};

export const getSchoolServiceOrderServiceTypeLabel = (
    type: SchoolServiceType,
): string => getOptionLabel(schoolServiceOrderServiceTypeOptions, type);

export const getSchoolServiceOrderFulfillmentTypeLabel = (
    type: SchoolServiceFulfillmentType,
): string => getOptionLabel(schoolServiceOrderFulfillmentTypeOptions, type);
