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
    Megaphone,
    Receipt,
    Settings,
    UserPlus,
    type LucideIcon,
} from 'lucide-react';

import type { NotificationSectionId, NotificationType } from './schemas';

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