import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

/**
 * Notification type used to categorize in-app notifications in a driving school app.
 *
 * Categories:
 * - Scheduling: reminders, cancellations, reschedules, confirmations.
 * - Course progress: milestones, missing requirements, deadlines.
 * - Exams (internal / state): exam scheduling, results, preparation reminders.
 * - Payments & documents: invoices, overdue payments, required documents, expiring eligibility.
 * - Driver Zone: submission moderation decisions, job offer alerts, legal update alerts and weekly digests.
 * - Communication: announcements.
 * - Account & system: security, policy changes, maintenance, general system info.
 */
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
        'instructor_assigned',
        'instructor_proposal',
        'instructor_proposal_response',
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
    // Unknown/new backend types degrade to a generic "system" notification
    // instead of 500-ing the whole notifications page.
    .catch('system');

const notificationPrioritySchema = z.enum(['low', 'medium', 'high']);

const notificationStatusSchema = z.enum([
    'success',
    'warning',
    'error',
    'info',
]);

const notificationDeliveryChannelSchema = z.enum([
    'platform',
    'email',
    'sms',
    'push',
]);

const notificationSchema = z.object({
    uuid: z.uuid(),
    type: notificationTypeSchema,
    title: z.string(),
    message: z.string(),
    status: notificationStatusSchema,
    priority: notificationPrioritySchema,
    read: z.boolean(),
    createdAt: z.union([dateTimeSchema, dateSchema]),
    schoolName: z.string().optional(),
    actionUrl: z.string().optional(),
    actionLabel: z.string().optional(),
    deliveredChannels: z
        .array(notificationDeliveryChannelSchema)
        .default(['platform']),
});

export type Notification = z.infer<typeof notificationSchema>;
export type NotificationType = z.infer<typeof notificationTypeSchema>;
export type NotificationPriority = z.infer<typeof notificationPrioritySchema>;
export type NotificationStatus = z.infer<typeof notificationStatusSchema>;
export type NotificationDeliveryChannel = z.infer<
    typeof notificationDeliveryChannelSchema
>;

const notificationSectionIdSchema = z.enum([
    'today',
    'yesterday',
    'last_7_days',
    'last_30_days',
    'older',
]);

const notificationSectionSchema = z.object({
    id: notificationSectionIdSchema,
    items: z.array(notificationSchema),
});

export const notificationsResponseSchema = z.object({
    items: z.array(notificationSchema),
    totalCount: z.number().int().min(0),
    unreadCount: z.number().int().min(0),
    channels: z.array(notificationDeliveryChannelSchema),
});

export const myNotificationsSchema = notificationsResponseSchema.extend({
    sections: z.array(notificationSectionSchema),
});

export const markNotificationReadResponseSchema = z.object({
    notification: notificationSchema,
    unreadCount: z.number().int().min(0),
});

export const markAllNotificationsReadResponseSchema = z.object({
    updatedCount: z.number().int().min(0),
    unreadCount: z.number().int().min(0),
});

export type NotificationsResponse = z.infer<typeof notificationsResponseSchema>;
export type MyNotifications = z.infer<typeof myNotificationsSchema>;
export type NotificationSection = z.infer<typeof notificationSectionSchema>;
export type NotificationSectionId = z.infer<typeof notificationSectionIdSchema>;
export type MarkNotificationReadResponse = z.infer<
    typeof markNotificationReadResponseSchema
>;
export type MarkAllNotificationsReadResponse = z.infer<
    typeof markAllNotificationsReadResponseSchema
>;
