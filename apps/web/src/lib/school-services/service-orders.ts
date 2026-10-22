import { z } from 'zod';

import type { SelectOption } from '@/components/select';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import {
    serviceOrderFulfillmentStatusSchema,
    serviceOrderStatusSchema,
} from '@/lib/status/service-orders';

import {
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
    SCHOOL_SERVICE_TYPE_OPTIONS,
} from './labels';
import {
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from './schemas';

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

export const serviceOrderServiceTypeOptions = SCHOOL_SERVICE_TYPE_OPTIONS;

export const serviceOrderFulfillmentTypeOptions =
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS;

const getOptionLabel = <TValue extends string>(
    options: readonly SelectOption[],
    value: TValue,
): string => options.find((option) => option.value === value)?.label ?? value;

export const getServiceOrderServiceTypeLabel = (type: string): string =>
    getOptionLabel(serviceOrderServiceTypeOptions, type);

export const getServiceOrderFulfillmentTypeLabel = (type: string): string =>
    getOptionLabel(serviceOrderFulfillmentTypeOptions, type);
