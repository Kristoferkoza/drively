import { z } from 'zod';

import type { SelectOption } from '@/components/select';
import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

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

// A service order reads the same to the learner and to the school, so both
// lists, their filters and the fulfilment dialog take it from these tables.
const SERVICE_ORDER_STATUS: Record<ServiceOrderStatus, StatusPresentation> = {
    PAID: { label: 'Opłacone', variant: 'success' },
    CANCELLED: { label: 'Anulowane', variant: 'destructive' },
    REFUNDED: { label: 'Zwrócone', variant: 'warning' },
};

const SERVICE_ORDER_FULFILLMENT_STATUS: Record<
    ServiceOrderFulfillmentStatus,
    StatusPresentation
> = {
    PENDING: { label: 'Do realizacji', variant: 'pending' },
    IN_PROGRESS: { label: 'W realizacji', variant: 'warning' },
    COMPLETED: { label: 'Zrealizowane', variant: 'success' },
    CANCELLED: { label: 'Anulowane', variant: 'destructive' },
};

export const getServiceOrderStatusLabel = (
    status: ServiceOrderStatus,
): string => safeGet(SERVICE_ORDER_STATUS, status)?.label ?? status;

export const getServiceOrderStatusVariant = (
    status: ServiceOrderStatus,
): BadgeVariant => safeGet(SERVICE_ORDER_STATUS, status)?.variant ?? 'default';

export const getServiceOrderFulfillmentStatusLabel = (
    status: ServiceOrderFulfillmentStatus,
): string => safeGet(SERVICE_ORDER_FULFILLMENT_STATUS, status)?.label ?? status;

export const getServiceOrderFulfillmentStatusVariant = (
    status: ServiceOrderFulfillmentStatus,
): BadgeVariant =>
    safeGet(SERVICE_ORDER_FULFILLMENT_STATUS, status)?.variant ?? 'default';

export const serviceOrderStatusOptions: SelectOption[] =
    serviceOrderStatusSchema.options.map((value) => ({
        value,
        label: getServiceOrderStatusLabel(value),
    }));

export const serviceOrderFulfillmentStatusOptions: SelectOption[] =
    serviceOrderFulfillmentStatusSchema.options.map((value) => ({
        value,
        label: getServiceOrderFulfillmentStatusLabel(value),
    }));
