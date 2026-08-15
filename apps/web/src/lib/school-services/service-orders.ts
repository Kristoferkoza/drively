import { z } from 'zod';

import type { SelectOption } from '@/components/select';
import type { BadgeVariant } from '@/components/ui/badge';

import {
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
    SCHOOL_SERVICE_TYPE_OPTIONS,
} from './labels';

export const serviceOrderStatusSchema = z.enum([
    'PAID',
    'CANCELLED',
    'REFUNDED',
]);

export const serviceOrderFulfillmentStatusSchema = z.enum([
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
]);

export type ServiceOrderStatus = z.infer<typeof serviceOrderStatusSchema>;
export type ServiceOrderFulfillmentStatus = z.infer<
    typeof serviceOrderFulfillmentStatusSchema
>;

/**
 * A service order has one set of statuses, whoever is looking at it.
 *
 * The student's own orders and the school's order list used to carry separate
 * copies of these lists, their labels and their badge variants. `DESIGN.md` §5
 * requires the same status to read the same on every surface, so a second copy
 * could only ever drift away from that rule.
 */

export const serviceOrderStatusOptions: SelectOption[] = [
    { value: 'PAID', label: 'Opłacone' },
    { value: 'CANCELLED', label: 'Anulowane' },
    { value: 'REFUNDED', label: 'Zwrócone' },
];

export const serviceOrderFulfillmentStatusOptions: SelectOption[] = [
    { value: 'PENDING', label: 'Do realizacji' },
    { value: 'IN_PROGRESS', label: 'W realizacji' },
    { value: 'COMPLETED', label: 'Zrealizowane' },
    { value: 'CANCELLED', label: 'Anulowane' },
];

export const serviceOrderServiceTypeOptions = SCHOOL_SERVICE_TYPE_OPTIONS;

export const serviceOrderFulfillmentTypeOptions =
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS;

const getOptionLabel = <TValue extends string>(
    options: readonly SelectOption[],
    value: TValue,
): string => options.find((option) => option.value === value)?.label ?? value;

export const getServiceOrderStatusLabel = (
    status: ServiceOrderStatus,
): string => getOptionLabel(serviceOrderStatusOptions, status);

export const getServiceOrderFulfillmentStatusLabel = (
    status: ServiceOrderFulfillmentStatus,
): string => getOptionLabel(serviceOrderFulfillmentStatusOptions, status);

export const getServiceOrderServiceTypeLabel = (type: string): string =>
    getOptionLabel(serviceOrderServiceTypeOptions, type);

export const getServiceOrderFulfillmentTypeLabel = (type: string): string =>
    getOptionLabel(serviceOrderFulfillmentTypeOptions, type);

export const getServiceOrderStatusVariant = (
    status: ServiceOrderStatus,
): BadgeVariant => {
    if (status === 'PAID') return 'success';
    if (status === 'REFUNDED') return 'warning';
    return 'destructive';
};

export const getServiceOrderFulfillmentStatusVariant = (
    status: ServiceOrderFulfillmentStatus,
): BadgeVariant => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'IN_PROGRESS') return 'warning';
    if (status === 'CANCELLED') return 'destructive';
    return 'pending';
};
