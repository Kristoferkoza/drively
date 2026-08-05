import {
    AlarmClock,
    BadgeCheck,
    Bell,
    BriefcaseBusiness,
    CalendarCheck,
    CalendarClock,
    CalendarSync,
    CalendarX,
    ChartColumn,
    CreditCard,
    FileText,
    FileWarning,
    GraduationCap,
    LifeBuoy,
    Megaphone,
    MessageSquare,
    Receipt,
    Scale,
    Settings,
    UserCheck,
    UserPlus,
    type LucideIcon,
} from 'lucide-react';

import type { NotificationType } from '../schemas';

export const getNotificationIcon = (type: NotificationType): LucideIcon => {
    switch (type) {
        case 'lesson_reminder':
            return CalendarClock;

        case 'lesson_proposed':
            return CalendarClock;

        case 'lesson_confirmed':
            return CalendarCheck;

        case 'lesson_rescheduled':
            return CalendarSync;

        case 'lesson_cancelled':
            return CalendarX;

        case 'lesson_proposal_expired':
            return CalendarX;

        case 'availability_request':
            return Bell;

        case 'new_student_assigned':
            return UserPlus;

        case 'instructor_assigned':
            return UserCheck;

        case 'instructor_proposal':
            return UserPlus;

        case 'instructor_proposal_response':
            return UserCheck;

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

        case 'chat_message':
            return MessageSquare;

        case 'driver_zone_submission':
            return FileText;

        case 'driver_zone_job_alert':
            return BriefcaseBusiness;

        case 'driver_zone_legal_update':
            return Scale;

        case 'driver_zone_weekly_digest':
            return Megaphone;

        case 'school_weekly_report':
            return ChartColumn;

        case 'document_ready':
            return FileText;

        case 'announcement':
            return Megaphone;

        case 'system':
            return Settings;

        default: {
            const exhaustiveType: never = type;
            return exhaustiveType;
        }
    }
};
