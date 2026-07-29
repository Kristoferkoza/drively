import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

/**
 * A pool of driving hours bought outside a course.
 *
 * Four numbers describe it and they are not interchangeable: purchased is what
 * was paid for, used is what was driven, scheduled is booked but not yet driven,
 * available is what can still be booked. Collapsing them into "left" would hide
 * exactly the case the learner asks about - hours that look free but are
 * already promised to a lesson next week.
 */
const hourBalanceSchema = z.object({
    uuid: z.string(),
    schoolName: z.string(),
    serviceName: z.string(),
    category: z.string().nullable(),
    status: z.string(),
    purchasedUnits: z.number(),
    usedUnits: z.number(),
    scheduledUnits: z.number(),
    availableUnits: z.number(),
    unitLabel: z.string().default(''),
    expiresAt: z.string().nullable(),
});

export type HourBalance = z.infer<typeof hourBalanceSchema>;

export function fetchHourBalances(): Promise<HourBalance[]> {
    return fetchValidated(
        z.array(hourBalanceSchema),
        '/api/v1/schools/my-driving-hour-balances/',
    );
}

// An extra service the learner bought from a school. Money is in minor units,
// like everywhere else.
const serviceOrderSchema = z.object({
    uuid: z.string(),
    schoolName: z.string(),
    serviceName: z.string(),
    status: z.string(),
    fulfillmentStatus: z.string(),
    quantity: z.number().int(),
    unitLabel: z.string().default(''),
    totalAmount: z.number().int(),
    createdAt: z.string(),
});

export type ServiceOrder = z.infer<typeof serviceOrderSchema>;

export function fetchServiceOrders(): Promise<ServiceOrder[]> {
    return fetchValidated(
        z.array(serviceOrderSchema),
        '/api/v1/schools/my-service-orders/',
    );
}
