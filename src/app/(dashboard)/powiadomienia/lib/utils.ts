import {
    AlarmClock,
    BadgeCheck,
    Bell,
    CalendarCheck,
    CalendarClock,
    CalendarSync,
    CalendarX,
    CreditCard,
    FileText,
    FileWarning,
    GraduationCap,
    LifeBuoy,
    Megaphone,
    Receipt,
    Settings,
    UserPlus,
    type LucideIcon,
} from 'lucide-react';

import type {
    Notification,
    NotificationSection,
    NotificationSectionId,
    NotificationType,
} from './schemas';

export const getNotificationIcon = (type: NotificationType): LucideIcon => {
    switch (type) {
        case 'lesson_reminder':
            return CalendarClock;

        case 'lesson_confirmed':
            return CalendarCheck;

        case 'lesson_rescheduled':
            return CalendarSync;

        case 'lesson_cancelled':
            return CalendarX;

        case 'availability_request':
            return Bell;

        case 'new_student_assigned':
            return UserPlus;

        case 'requirement_missing':
            return FileWarning;

        case 'deadline_reminder':
            return AlarmClock;

        case 'exam_scheduled':
            return GraduationCap;

        case 'exam_result':
            return BadgeCheck;

        case 'payment_due':
            return CreditCard;

        case 'payment_overdue':
            return Receipt;

        case 'payment_status':
            return CreditCard;

        case 'payment_refund':
            return Receipt;

        case 'payment_subscription':
            return CalendarClock;

        case 'payment_complaint':
            return LifeBuoy;

        case 'document_ready':
            return FileText;

        case 'announcement':
            return Megaphone;

        case 'system':
            return Settings;

        default:
            throw new Error(`Unhandled notification type: ${String(type)}`);
    }
};

export const getSectionTitle = (id: NotificationSectionId): string => {
    switch (id) {
        case 'today':
            return 'Dzisiaj';
        case 'yesterday':
            return 'Wczoraj';
        case 'last_7_days':
            return 'Ostatnie 7 dni';
        case 'last_30_days':
            return 'Ostatnie 30 dni';
        case 'older':
            return 'Starsze';
        default: {
            const _exhaustive: never = id;
            return _exhaustive;
        }
    }
};

/**
 * Computes start of day for a fixed timezone offset, independent of runtime timezone.
 * The default offset matches Polish winter time and is enough for UI grouping.
 */
const startOfDayWithOffset = (date: Date, offsetMinutes: number) => {
    const offsetMs = offsetMinutes * 60_000;
    const shifted = new Date(date.getTime() + offsetMs);

    const y = shifted.getUTCFullYear();
    const m = shifted.getUTCMonth();
    const d = shifted.getUTCDate();

    return new Date(Date.UTC(y, m, d) - offsetMs);
};

const addDays = (date: Date, days: number) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
};

export const groupNotificationsByDate = (
    notifications: Notification[],
    now = new Date(),
    tzOffsetMinutes = 60,
): NotificationSection[] => {
    const sorted = [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const todayStart = startOfDayWithOffset(now, tzOffsetMinutes);
    const yesterdayStart = addDays(todayStart, -1);

    const last7Start = addDays(todayStart, -7);
    const last30Start = addDays(todayStart, -30);

    const sections: Record<NotificationSectionId, NotificationSection> = {
        today: { id: 'today', items: [] },
        yesterday: { id: 'yesterday', items: [] },
        last_7_days: { id: 'last_7_days', items: [] },
        last_30_days: { id: 'last_30_days', items: [] },
        older: { id: 'older', items: [] },
    };

    for (const notification of sorted) {
        const createdAt = notification.createdAt;
        const dayStart = startOfDayWithOffset(createdAt, tzOffsetMinutes);

        if (createdAt.getTime() > now.getTime()) {
            continue;
        }

        if (dayStart.getTime() === todayStart.getTime()) {
            sections.today.items.push(notification);
            continue;
        }

        if (dayStart.getTime() === yesterdayStart.getTime()) {
            sections.yesterday.items.push(notification);
            continue;
        }

        if (createdAt.getTime() >= last7Start.getTime()) {
            sections.last_7_days.items.push(notification);
            continue;
        }

        if (createdAt.getTime() >= last30Start.getTime()) {
            sections.last_30_days.items.push(notification);
            continue;
        }

        sections.older.items.push(notification);
    }

    return [
        sections.today,
        sections.yesterday,
        sections.last_7_days,
        sections.last_30_days,
        sections.older,
    ].filter((section) => section.items.length > 0);
};
