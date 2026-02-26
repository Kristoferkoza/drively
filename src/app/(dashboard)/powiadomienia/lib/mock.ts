import type {
    MyNotifications,
    Notification,
    NotificationSection,
    NotificationSectionId,
} from './schemas';

// Jeśli API będzie zwracało JSON, to createdAt przyjdzie jako string (ISO).
// dateSchema powinno to ogarnąć (np. transform/coerce), więc parsujemy przez notificationSchema.

export const rawNotificationsMock: Notification[] = [
    {
        uuid: 'b1bbb19f-cfd2-4f6e-8dca-32c15cf66506',
        type: 'lesson_reminder',
        title: 'Lesson tomorrow at 7:30',
        message:
            'Reminder: Driving lesson with instructor Marta K. on Friday at 07:30.',
        status: 'info',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-26T07:10:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lessons/next',
        actionLabel: 'View lesson',
    },
    {
        uuid: '2b189a36-8959-4b70-9de8-db81a8bbf9b9',
        type: 'lesson_confirmed',
        title: 'Lesson confirmed',
        message: 'Your lesson on Friday at 07:30 has been confirmed.',
        status: 'success',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-26T07:30:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lessons',
        actionLabel: 'Open schedule',
    },
    {
        uuid: '0fb4eb61-f14a-449a-abae-5a9ebb4d1b74',
        type: 'lesson_rescheduled',
        title: 'Lesson rescheduled',
        message:
            'Lesson moved from 16:00 to 18:00 on Monday. Please confirm if it works for you.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-25T18:05:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lessons/requests',
        actionLabel: 'Review change',
    },
    {
        uuid: '7fabec5b-a2f3-4873-9c93-5c5d674e814a',
        type: 'lesson_cancelled',
        title: 'Lesson cancelled',
        message:
            'Today’s lesson was cancelled due to instructor unavailability. Please pick a new slot.',
        status: 'error',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-24T09:20:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lessons/book',
        actionLabel: 'Book new lesson',
    },
    {
        uuid: '4615a4c1-c6a7-4669-bc2f-1f9247d2a99d',
        type: 'availability_request',
        title: 'New availability request',
        message:
            'A student requested availability for next week. Add slots to your calendar.',
        status: 'info',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-23T12:10:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/instructor/availability',
        actionLabel: 'Manage availability',
    },
    {
        uuid: '75a5d9e0-6bf8-4314-89a8-7614c6cc5f74',
        type: 'new_student_assigned',
        title: 'New student assigned',
        message:
            'You have been assigned a new student: Jan Nowak. Please review their profile.',
        status: 'success',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-22T09:00:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/instructor/students/jan-nowak',
        actionLabel: 'Open student',
    },
    {
        uuid: '0d00f91c-9f75-4ee6-8470-3ed1adca9ac1',
        type: 'requirement_missing',
        title: 'Missing requirement: medical certificate',
        message:
            'Please upload your medical certificate to continue booking lessons.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-19T10:00:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/profile/documents',
        actionLabel: 'Upload document',
    },
    {
        uuid: '7ee3a6ad-ff3b-49c9-8e6f-4d5e541ccf2c',
        type: 'deadline_reminder',
        title: 'Deadline reminder',
        message:
            'Your theory access expires in 7 days. Finish the modules to keep your progress.',
        status: 'info',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-18T08:00:00.000Z'),
        actionUrl: '/app/theory',
        actionLabel: 'Continue theory',
    },
    {
        uuid: '9d8a3a44-0d8b-4dc1-8c0c-4c3a00c5cdd2',
        type: 'exam_scheduled',
        title: 'Exam scheduled: Practical',
        message:
            'Your practical exam is scheduled for 2026-03-05 09:10. Good luck!',
        status: 'info',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-17T15:30:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/exams',
        actionLabel: 'View details',
    },
    {
        uuid: 'd0f6b1e3-8e9d-4f9c-bf7c-6c0f2dfad1bb',
        type: 'exam_result',
        title: 'Exam result available',
        message: 'Your theory exam result is available. Tap to view details.',
        status: 'success',
        priority: 'high',
        read: true,
        createdAt: new Date('2026-02-16T11:05:00.000Z'),
        actionUrl: '/app/exams/results/theory',
        actionLabel: 'See result',
    },
    {
        uuid: 'f3f1c2a7-5c31-48fd-b3b8-6b2f9b9c5f32',
        type: 'payment_due',
        title: 'Payment due',
        message: 'Invoice #FV/2026/0215 issued. Please pay within 3 days.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-15T09:15:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/payments/invoices/FV-2026-0215',
        actionLabel: 'Pay now',
    },
    {
        uuid: '66d95c51-1d6c-4a79-9e34-2a2b695fc75a',
        type: 'payment_overdue',
        title: 'Payment overdue',
        message:
            'Your payment is overdue by 5 days. Some features may be limited until payment is received.',
        status: 'error',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-14T07:50:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/payments',
        actionLabel: 'Resolve payment',
    },
    {
        uuid: '59c5c4b7-6b0d-4caa-93dd-7992f2b44ac7',
        type: 'document_ready',
        title: 'Document ready',
        message: 'Your course attendance certificate is ready to download.',
        status: 'success',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-13T13:40:00.000Z'),
        actionUrl: '/app/documents/certificates',
        actionLabel: 'Download',
    },
    {
        uuid: '3e0b0c18-6b1e-4fb6-b5b1-02d03bb34df3',
        type: 'announcement',
        title: 'School announcement',
        message: 'New practice slots available on weekends. Book early!',
        status: 'info',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-11T09:00:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lessons/book',
        actionLabel: 'Book a slot',
    },
    {
        uuid: '47bf7f5f-0da2-4ac9-96d0-d2f6eaf0c172',
        type: 'system',
        title: 'Maintenance window',
        message:
            'System maintenance planned for 2026-02-28 01:00–03:00. Some features may be unavailable.',
        status: 'warning',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-10T07:00:00.000Z'),
    },

    // ---- More variety across schools / contexts ----

    {
        uuid: 'e8182ca1-0d35-498a-9a1f-fd87a62485f2',
        type: 'lesson_reminder',
        title: 'Lesson in 2 hours',
        message:
            'You have a driving lesson today at 17:00. Please arrive 10 minutes early.',
        status: 'info',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-26T13:55:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/lessons/12345',
        actionLabel: 'Open lesson',
    },
    {
        uuid: '0fbd6d19-9e24-4f27-8bda-77d252c5b6c3',
        type: 'lesson_confirmed',
        title: 'Instructor confirmed your booking',
        message: 'Lesson on 2026-02-27 at 19:00 is confirmed.',
        status: 'success',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-26T10:05:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/lessons',
        actionLabel: 'See schedule',
    },
    {
        uuid: 'd3cf6fef-2fef-4f38-a20d-cc7d7f064b36',
        type: 'lesson_rescheduled',
        title: 'Schedule update',
        message: 'Instructor proposed moving your lesson to Saturday 10:30.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-25T20:10:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/lessons/requests',
        actionLabel: 'Respond',
    },
    {
        uuid: 'c6d80f4f-58f2-4a5a-9c6f-146f5b820f13',
        type: 'availability_request',
        title: 'Add weekend availability',
        message:
            'Weekend demand is high. Please add at least 3 available slots for Saturday/Sunday.',
        status: 'info',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-25T06:30:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/instructor/availability',
        actionLabel: 'Add slots',
    },
    {
        uuid: 'c5c0870b-2ca7-4a51-a50d-9e6c6c7a17b6',
        type: 'new_student_assigned',
        title: 'Assigned: Student transfer',
        message:
            'Student “Katarzyna P.” has been transferred to you. Please check pending lessons.',
        status: 'info',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-24T14:00:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/instructor/students/katarzyna-p',
        actionLabel: 'Review',
    },
    {
        uuid: 'a915b94b-1960-4a5b-8ab3-4b01b35c3e8b',
        type: 'requirement_missing',
        title: 'Profile incomplete',
        message:
            'Please add your ID number to your profile to proceed with exam booking.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-22T07:20:00.000Z'),
        actionUrl: '/app/profile',
        actionLabel: 'Complete profile',
    },
    {
        uuid: 'e2a00d2e-7a3d-4c84-9f15-06c3100b1f13',
        type: 'deadline_reminder',
        title: 'Reminder: last day to confirm',
        message:
            'Please confirm your lesson change request today to avoid auto-cancellation.',
        status: 'warning',
        priority: 'high',
        read: true,
        createdAt: new Date('2026-02-21T11:00:00.000Z'),
        actionUrl: '/app/lessons/requests',
        actionLabel: 'Confirm now',
    },
    {
        uuid: '4e7e2b04-5c46-4a82-91f8-079d8f8c7a2d',
        type: 'exam_scheduled',
        title: 'Exam scheduled: Theory',
        message: 'Theory exam booked for 2026-03-02 08:00.',
        status: 'info',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-20T10:10:00.000Z'),
        actionUrl: '/app/exams/theory',
        actionLabel: 'Open exam',
    },
    {
        uuid: 'f7df7a2f-5d86-41b5-8d84-2c94c3058d6d',
        type: 'exam_result',
        title: 'Practical exam: failed',
        message: 'Result posted. Don’t worry — you can rebook after 7 days.',
        status: 'error',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-19T16:05:00.000Z'),
        actionUrl: '/app/exams/results/practical',
        actionLabel: 'See feedback',
    },
    {
        uuid: '2ad77788-4382-4639-b68b-3ddf9e0e9e0f',
        type: 'payment_due',
        title: 'New invoice issued',
        message: 'Invoice #FV/2026/0301 for additional hours has been issued.',
        status: 'info',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-18T09:45:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/payments/invoices/FV-2026-0301',
        actionLabel: 'Open invoice',
    },
    {
        uuid: 'f8e6e924-bd18-4c0a-82a8-f0ddf9d06e3b',
        type: 'payment_overdue',
        title: 'Payment overdue: invoice FV/2026/0301',
        message:
            'Your invoice is overdue. Please settle it to continue booking lessons.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-17T08:30:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/payments',
        actionLabel: 'Pay',
    },
    {
        uuid: '34a7e1b4-1b2e-4b86-95ce-e33f1bd78cfe',
        type: 'document_ready',
        title: 'Document ready: course agreement',
        message: 'Your course agreement PDF is ready.',
        status: 'success',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-16T12:00:00.000Z'),
        actionUrl: '/app/documents/agreements',
        actionLabel: 'Open document',
    },
    {
        uuid: '0b9b8778-9f51-4f46-9c70-4bfb8d74b5f5',
        type: 'announcement',
        title: 'Weekend route update',
        message:
            'Due to roadworks, the usual training route is temporarily changed.',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-14T10:00:00.000Z'),
        schoolName: 'OSK Motostart',
    },
    {
        uuid: '4b3a7f3c-00bd-4b22-8f2c-6fbf1a4c77d1',
        type: 'system',
        title: 'Security update',
        message:
            'We updated our security settings. Please re-login if you experience issues.',
        status: 'info',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-13T06:00:00.000Z'),
    },

    // ---- A few more for UI edge-cases (no actionUrl, long messages, etc.) ----

    {
        uuid: 'b9f8a7fd-58bf-4ce7-9fa5-e7d2d7f4f7ab',
        type: 'lesson_cancelled',
        title: 'Lesson cancelled (student no-show)',
        message:
            'The lesson was marked as cancelled because the student did not show up within 15 minutes. Please review the cancellation policy in the school settings if you want to adjust it.',
        status: 'warning',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-12T09:35:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
    },
    {
        uuid: 'c0c89c0a-7997-4a86-a27b-77c3d1d7c5c2',
        type: 'lesson_reminder',
        title: 'Reminder',
        message:
            'You have a lesson today. Remember to bring your ID and training booklet.',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-11T08:10:00.000Z'),
        actionUrl: '/app/lessons/today',
        actionLabel: 'Today',
    },
    {
        uuid: 'baf3f3de-0ae2-49ef-8728-bbd2c7c05f0a',
        type: 'deadline_reminder',
        title: 'Deadline: documents expiring',
        message:
            'Your medical certificate will expire soon. Upload a new one to avoid disruptions.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-10T12:30:00.000Z'),
        actionUrl: '/app/profile/documents',
        actionLabel: 'Update documents',
    },
    {
        uuid: '17a4f690-0de2-4a20-8c37-3bcb1f0c6f7f',
        type: 'document_ready',
        title: 'Document ready: invoice PDF',
        message:
            'Your invoice PDF is ready to download for accounting purposes.',
        status: 'info',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-07T08:00:00.000Z'),
        actionUrl: '/app/payments/invoices',
        actionLabel: 'Invoices',
    },
    {
        uuid: 'af0b0d7e-5e7d-4b49-b9b1-8f6f4d8b2b73',
        type: 'announcement',
        title: 'Holiday hours',
        message:
            'On 2026-03-01 the office is closed. Lessons continue as scheduled.',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-06T09:00:00.000Z'),
        schoolName: 'OSK Motostart',
    },
    {
        uuid: '9c3b0e55-3a98-4b58-9a4c-5b8f2e7e9a11',
        type: 'system',
        title: 'Sync issue detected',
        message:
            'We detected a temporary syncing issue with calendars. Your data is safe; retry in a few minutes.',
        status: 'error',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-05T14:22:00.000Z'),
    },
];

// MOCK API

const delay = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

export const getNotificationsMock = async (opts?: {
    delayMs?: number;
}): Promise<Notification[]> => {
    if (opts?.delayMs) await delay(opts.delayMs);

    return rawNotificationsMock;
};

/**
 * Computes "start of day" for a fixed timezone offset (in minutes), independent of runtime timezone.
 * Example: CET (Europe/Warsaw in winter) => +60
 */
const startOfDayWithOffset = (date: Date, offsetMinutes: number) => {
    const offsetMs = offsetMinutes * 60_000;
    const shifted = new Date(date.getTime() + offsetMs);

    const y = shifted.getUTCFullYear();
    const m = shifted.getUTCMonth();
    const d = shifted.getUTCDate();

    // Midnight in the offset timezone -> convert back to UTC by subtracting offset
    return new Date(Date.UTC(y, m, d) - offsetMs);
};

const addDays = (date: Date, days: number) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
};

const groupNotificationsBackend = (
    notifications: Notification[],
    now: Date,
    tzOffsetMinutes: number,
): NotificationSection[] => {
    const sorted = [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const todayStart = startOfDayWithOffset(now, tzOffsetMinutes);
    const yesterdayStart = addDays(todayStart, -1);

    // "Last 7/30 days" as day-based buckets (from midnight), not rolling 7*24h.
    const last7Start = addDays(todayStart, -7);
    const last30Start = addDays(todayStart, -30);

    const sections: Record<NotificationSectionId, NotificationSection> = {
        future: { id: 'future', items: [] },
        today: { id: 'today', items: [] },
        yesterday: { id: 'yesterday', items: [] },
        last_7_days: { id: 'last_7_days', items: [] },
        last_30_days: { id: 'last_30_days', items: [] },
        older: { id: 'older', items: [] },
    };

    for (const n of sorted) {
        const t = n.createdAt;
        const dayStart = startOfDayWithOffset(t, tzOffsetMinutes);

        if (t.getTime() > now.getTime()) {
            sections.future.items.push(n);
            continue;
        }

        if (dayStart.getTime() === todayStart.getTime()) {
            sections.today.items.push(n);
            continue;
        }

        if (dayStart.getTime() === yesterdayStart.getTime()) {
            sections.yesterday.items.push(n);
            continue;
        }

        if (t.getTime() >= last7Start.getTime()) {
            sections.last_7_days.items.push(n);
            continue;
        }

        if (t.getTime() >= last30Start.getTime()) {
            sections.last_30_days.items.push(n);
            continue;
        }

        sections.older.items.push(n);
    }

    // Jawna kolejność (bez dynamicznego sections[id]) — mniej fałszywych alarmów w skanerach.
    const ordered: NotificationSection[] = [
        sections.future,
        sections.today,
        sections.yesterday,
        sections.last_7_days,
        sections.last_30_days,
        sections.older,
    ];

    return ordered.filter((s) => s.items.length > 0);
};

const countUnread = (notifications: Notification[]) =>
    notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0);

/**
 * Mock backend response: grouped sections + unreadCount.
 */
export const getMyNotificationsMock = async (opts?: {
    delayMs?: number;
}): Promise<MyNotifications> => {
    if (opts?.delayMs) await delay(opts.delayMs);

    const now = new Date();
    const tzOffsetMinutes = 60;

    const notifications = rawNotificationsMock;

    const response: MyNotifications = {
        unreadCount: countUnread(notifications),
        sections: groupNotificationsBackend(
            notifications,
            now,
            tzOffsetMinutes,
        ),
    };

    return response;
};
