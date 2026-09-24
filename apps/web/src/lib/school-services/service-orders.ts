import { z } from 'zod';

import type { SelectOption } from '@/components/select';
import type { BadgeVariant } from '@/components/ui/badge';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import { safeGet } from '@/utils/safe-get';

import {
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
    SCHOOL_SERVICE_TYPE_OPTIONS,
} from './labels';
import {
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from './schemas';

const serviceOrderStatusSchema = z.enum(['PAID', 'CANCELLED', 'REFUNDED']);

export const serviceOrderFulfillmentStatusSchema = z.enum([
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
]);

/** The order as both the learner and the school read it; each side adds who it concerns. */
export const serviceOrderBaseSchema = z.object({
    uuid: z.uuid(),
    schoolUuid: z.uuid(),
    serviceUuid: z.uuid(),
    serviceName: z.string(),
    status: serviceOrderStatusSchema,
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    fulfillmentStatus: serviceOrderFulfillmentStatusSchema,
    quantity: z.number().int().positive(),
    unitLabel: z.string(),
    unitPrice: z.number().int().nonnegative(),
    totalAmount: z.number().int().nonnegative(),
    sourceLabel: z.string(),
    paidAt: dateTimeSchema.nullable(),
    fulfilledAt: dateTimeSchema.nullable(),
    fulfillmentNote: z.string(),
    drivingHourBalanceUuid: z.uuid().nullable(),
    metadata: z.record(z.string(), z.unknown()).default({}),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export type ServiceOrderStatus = z.infer<typeof serviceOrderStatusSchema>;
export type ServiceOrderFulfillmentStatus = z.infer<
    typeof serviceOrderFulfillmentStatusSchema
>;

// A service order has one set of statuses, whoever is looking. The two lists used
// to carry separate copies, which could only drift from the rule that a status
// reads the same on every surface.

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

const SERVICE_ORDER_STATUS_VARIANT: Record<ServiceOrderStatus, BadgeVariant> = {
    PAID: 'success',
    CANCELLED: 'destructive',
    REFUNDED: 'warning',
};

const SERVICE_ORDER_FULFILLMENT_STATUS_VARIANT: Record<
    ServiceOrderFulfillmentStatus,
    BadgeVariant
> = {
    PENDING: 'pending',
    IN_PROGRESS: 'warning',
    COMPLETED: 'success',
    CANCELLED: 'destructive',
};

export const getServiceOrderStatusVariant = (
    status: ServiceOrderStatus,
): BadgeVariant => safeGet(SERVICE_ORDER_STATUS_VARIANT, status) ?? 'secondary';

export const getServiceOrderFulfillmentStatusVariant = (
    status: ServiceOrderFulfillmentStatus,
): BadgeVariant =>
    safeGet(SERVICE_ORDER_FULFILLMENT_STATUS_VARIANT, status) ?? 'secondary';
