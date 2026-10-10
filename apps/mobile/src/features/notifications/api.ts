import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// Mirror of the backend UserNotificationSerializer / web notificationSchema.
// Unknown/new backend types degrade to 'system' instead of failing the whole
// list (the backend adds notification types over time).
const notificationTypeSchema = z
    .enum([
        'lesson_reminder',
        'lesson_proposed',
        'lesson_confirmed',
        'lesson_rescheduled',
        'lesson_cancelled',
        'lesson_proposal_expired',
        'availability_request',
        'new_student_assigned',
        'school_join_request_decided',
        'school_join_request_received',
        'instructor_assigned',
        'instructor_proposal',
        'instructor_proposal_response',
        'requirement_missing',
        'deadline_reminder',
        'exam_scheduled',
        'exam_result',
        'exam_reassigned',
        'payment_due',
        'payment_overdue',
        'payment_status',
        'payment_refund',
        'payment_subscription',
        'payment_complaint',
        'chat_message',
        'driver_zone_submission',
        'driver_zone_job_alert',
        'driver_zone_legal_update',
        'driver_zone_weekly_digest',
        'school_weekly_report',
        'document_ready',
        'announcement',
        'system',
    ])
    .catch('system');

const notificationStatusSchema = z.enum([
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

// Backend `status` query param: all | unread | read (see NotificationInboxView).
export type NotificationStatusFilter = 'all' | 'unread' | 'read';

// The inbox is offset/limit paginated ({ items, totalCount, unreadCount }); the
// first page (backend default limit 20) is enough for the initial screen.
// Load-more is a later slice; C02 adds status filter + mark-read.
export function fetchNotifications(
    status: NotificationStatusFilter = 'all',
): Promise<NotificationsResponse> {
    // `status=all` is the backend default, so omit it (keeps the URL clean).
    const query = status === 'all' ? '' : `?status=${status}`;
    return fetchValidated(
        notificationsResponseSchema,
        `/api/v1/auth/notifications/${query}`,
    );
}

// Both mark-read endpoints return the recomputed global unread count; that's all
// the UI needs (the list is refetched via query invalidation on success).
const readResponseSchema = z.object({
    unreadCount: z.number().int().min(0),
});

export function markNotificationRead(
    uuid: string,
): Promise<z.infer<typeof readResponseSchema>> {
    return fetchValidated(
        readResponseSchema,
        `/api/v1/auth/notifications/${uuid}/read/`,
        { method: 'POST' },
    );
}

export function markAllNotificationsRead(): Promise<
    z.infer<typeof readResponseSchema>
> {
    return fetchValidated(
        readResponseSchema,
        '/api/v1/auth/notifications/read-all/',
        { method: 'POST' },
    );
}
