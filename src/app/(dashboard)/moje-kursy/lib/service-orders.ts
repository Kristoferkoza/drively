import { z } from 'zod';

import type { BadgeVariant } from '@/components/ui/badge';
import type { SelectOption } from '@/components/select';

import {
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
    SCHOOL_SERVICE_TYPE_OPTIONS,
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from '@/lib/school-services';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const myServiceOrderStatusSchema = z.enum([
    'PAID',
    'CANCELLED',
    'REFUNDED',
]);

export const myServiceOrderFulfillmentStatusSchema = z.enum([
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
]);

export const myServiceOrderSchema = z.object({
    uuid: z.uuid(),
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
    serviceUuid: z.uuid(),
    serviceName: z.string().min(1),
    status: myServiceOrderStatusSchema,
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    fulfillmentStatus: myServiceOrderFulfillmentStatusSchema,
    quantity: z.number().int().positive(),
    unitLabel: z.string().min(1),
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

export const myServiceOrdersResponseSchema = z.object({
    orders: z.array(myServiceOrderSchema),
    ordersTotalCount: z.number().int().nonnegative(),
});

export const rawMyServiceOrdersResponseSchema = createRawSchema(
    myServiceOrdersResponseSchema,
);
export const rawMyServiceOrderSchema = createRawSchema(myServiceOrderSchema);

export const myServiceOrderStatusOptions: SelectOption[] = [
    { value: 'PAID', label: 'Opłacone' },
    { value: 'CANCELLED', label: 'Anulowane' },
    { value: 'REFUNDED', label: 'Zwrócone' },
];

export const myServiceOrderFulfillmentStatusOptions: SelectOption[] = [
    { value: 'PENDING', label: 'Do realizacji' },
    { value: 'IN_PROGRESS', label: 'W realizacji' },
    { value: 'COMPLETED', label: 'Zrealizowane' },
    { value: 'CANCELLED', label: 'Anulowane' },
];

export const myServiceOrderServiceTypeOptions: SelectOption[] = [
    ...SCHOOL_SERVICE_TYPE_OPTIONS,
];

export const myServiceOrderFulfillmentTypeOptions: SelectOption[] = [
    ...SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
];

const getOptionLabel = <TValue extends string>(
    options: readonly SelectOption[],
    value: TValue,
): string => options.find((option) => option.value === value)?.label ?? value;

export const getMyServiceOrderStatusLabel = (
    status: MyServiceOrderStatus,
): string => getOptionLabel(myServiceOrderStatusOptions, status);

export const getMyServiceOrderFulfillmentStatusLabel = (
    status: MyServiceOrderFulfillmentStatus,
): string => getOptionLabel(myServiceOrderFulfillmentStatusOptions, status);

export const getMyServiceOrderServiceTypeLabel = (
    type: MyServiceOrder['serviceType'],
): string => getOptionLabel(myServiceOrderServiceTypeOptions, type);

export const getMyServiceOrderFulfillmentTypeLabel = (
    type: MyServiceOrder['fulfillmentType'],
): string => getOptionLabel(myServiceOrderFulfillmentTypeOptions, type);

export const getMyServiceOrderStatusVariant = (
    status: MyServiceOrderStatus,
): BadgeVariant => {
    if (status === 'PAID') return 'success';
    if (status === 'REFUNDED') return 'warning';
    return 'destructive';
};

export const getMyServiceOrderFulfillmentStatusVariant = (
    status: MyServiceOrderFulfillmentStatus,
): BadgeVariant => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'IN_PROGRESS') return 'warning';
    if (status === 'CANCELLED') return 'destructive';
    return 'pending';
};

export type MyServiceOrderStatus = z.infer<typeof myServiceOrderStatusSchema>;
export type MyServiceOrderFulfillmentStatus = z.infer<
    typeof myServiceOrderFulfillmentStatusSchema
>;
export type MyServiceOrder = z.infer<typeof myServiceOrderSchema>;
export type MyServiceOrdersResponse = z.infer<
    typeof myServiceOrdersResponseSchema
>;
