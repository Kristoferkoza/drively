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

import type { NotificationType } from './schemas';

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
