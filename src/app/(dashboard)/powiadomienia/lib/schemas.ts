import { z } from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

/**
 * Notification type used to categorize in-app notifications in a driving school app.
 *
 * Categories:
 * - Scheduling (lessons / availability / changes): reminders, cancellations, reschedules, confirmations.
 * - Course progress (milestones / requirements): reaching milestones, missing requirements, deadlines.
 * - Exams (internal / state): exam scheduling, results, preparation reminders.
 * - Payments & documents: invoices, overdue payments, required documents, expiring eligibility.
 * - Communication: announcements.
 * - Account & system: security, policy changes, maintenance, general system info.
 *
 * Types:
 * - `lesson_reminder` — upcoming driving lesson reminder (student and instructor).
 * - `lesson_confirmed` — lesson confirmed by the other side (or auto-confirmed).
 * - `lesson_rescheduled` — lesson time/date changed.
 * - `lesson_cancelled` — lesson cancelled.
 * - `availability_request` — request to add/adjust availability (mostly instructor-facing).
 * - `new_student_assigned` — instructor got assigned a new student / student got assigned an instructor.
 * - `requirement_missing` — missing requirement (e.g., medical, profile data, consent, documents).
 * - `deadline_reminder` — deadline approaching (e.g., theory expiry, exam booking window, documents).
 * - `exam_scheduled` — exam date/time scheduled (theory/practical).
 * - `exam_result` — exam result available (pass/fail).
 * - `payment_due` — payment required / invoice issued.
 * - `payment_overdue` — payment overdue / access limited (if applicable).
 * - `document_ready` — document generated and ready (certificate/confirmation).
 * - `announcement` — school-wide or group announcement.
 * - `system` — technical/system notification (maintenance, outages, policy updates).
 */
export const notificationTypeSchema = z.enum([
    'lesson_reminder',
    'lesson_confirmed',
    'lesson_rescheduled',
    'lesson_cancelled',
    'availability_request',
    'new_student_assigned',
    'requirement_missing',
    'deadline_reminder',
    'exam_scheduled',
    'exam_result',
    'payment_due',
    'payment_overdue',
    'document_ready',
    'announcement',
    'system',
]);

export const notificationPrioritySchema = z.enum(['low', 'medium', 'high']);

export const notificationStatusSchema = z.enum([
    'success',
    'warning',
    'error',
    'info',
]);

export const notificationSchema = z.object({
    uuid: z.uuid(),
    type: notificationTypeSchema,
    title: z.string(),
    message: z.string(),
    status: notificationStatusSchema,
    priority: notificationPrioritySchema,
    read: z.boolean(),
    createdAt: dateSchema,
    schoolName: z.string().optional(),
    actionUrl: z.string().optional(),
    actionLabel: z.string().optional(),
});

export type Notification = z.infer<typeof notificationSchema>;
export type NotificationType = z.infer<typeof notificationTypeSchema>;
export type NotificationPriority = z.infer<typeof notificationPrioritySchema>;
export type NotificationStatus = z.infer<typeof notificationStatusSchema>;

export const notificationSectionIdSchema = z.enum([
    'future',
    'today',
    'yesterday',
    'last_7_days',
    'last_30_days',
    'older',
]);

export const notificationSectionSchema = z.object({
    id: notificationSectionIdSchema,
    items: z.array(notificationSchema),
});

export const myNotificationsSchema = z.object({
    unreadCount: z.number().int(),
    sections: z.array(notificationSectionSchema),
});

export type MyNotifications = z.infer<typeof myNotificationsSchema>;
export type NotificationSection = z.infer<typeof notificationSectionSchema>;
export type NotificationSectionId = z.infer<typeof notificationSectionIdSchema>;
