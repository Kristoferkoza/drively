import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// Mirror of the backend UserNotificationSerializer / web notificationSchema.
// Unknown/new backend types degrade to 'system' instead of failing the whole
// list (the backend adds notification types over time).
export const notificationTypeSchema = z
    .enum([
        'lesson_reminder',
        'lesson_proposed',
        'lesson_confirmed',
        'lesson_rescheduled',
        'lesson_cancelled',
        'lesson_proposal_expired',
        'availability_request',
        'new_student_assigned',
        'instructor_assigned',
        'requirement_missing',
        'deadline_reminder',
        'exam_scheduled',
        'exam_result',
        'payment_due',
        'payment_overdue',
        'payment_status',
        'payment_refund',
        'payment_subscription',
        'payment_complaint',
        'driver_zone_submission',
        'driver_zone_job_alert',
        'driver_zone_legal_update',
        'driver_zone_weekly_digest',
        'document_ready',
        'announcement',
        'system',
    ])
    .catch('system');

export const notificationStatusSchema = z.enum([
    'success',
    'warning',
    'error',
    'info',
]);
export type NotificationStatus = z.infer<typeof notificationStatusSchema>;

export const notificationSchema = z.object({
    uuid: z.string(),
    type: notificationTypeSchema,
    title: z.string(),
    message: z.string(),
    status: notificationStatusSchema,
    priority: z.enum(['low', 'medium', 'high']),
    read: z.boolean(),
    createdAt: z.string(),
    schoolName: z.string().optional(),
    actionUrl: z.string().optional(),
    actionLabel: z.string().optional(),
});

export type Notification = z.infer<typeof notificationSchema>;

const notificationsResponseSchema = z.object({
    items: z.array(notificationSchema),
    totalCount: z.number().int().min(0),
    unreadCount: z.number().int().min(0),
});

export type NotificationsResponse = z.infer<typeof notificationsResponseSchema>;

// The inbox is offset/limit paginated ({ items, totalCount, unreadCount }); the
// first page (backend default limit 20) is enough for the initial screen.
// Load-more is a later slice; C01 is the list + unread count.
export function fetchNotifications(): Promise<NotificationsResponse> {
    return fetchValidated(
        notificationsResponseSchema,
        '/api/v1/auth/notifications/',
    );
}
