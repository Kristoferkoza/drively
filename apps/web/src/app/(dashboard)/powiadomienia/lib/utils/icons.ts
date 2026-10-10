import {
    AlarmClock,
    ArrowRightLeft,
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

const notificationIcons: Record<NotificationType, LucideIcon> = {
    lesson_reminder: CalendarClock,
    lesson_proposed: CalendarClock,
    lesson_confirmed: CalendarCheck,
    lesson_rescheduled: CalendarSync,
    lesson_cancelled: CalendarX,
    lesson_proposal_expired: CalendarX,
    availability_request: Bell,
    new_student_assigned: UserPlus,
    school_join_request_decided: UserCheck,
    school_join_request_received: UserPlus,
    instructor_assigned: UserCheck,
    instructor_proposal: UserPlus,
    instructor_proposal_response: UserCheck,
    requirement_missing: FileWarning,
    deadline_reminder: AlarmClock,
    exam_scheduled: GraduationCap,
    exam_result: BadgeCheck,
    exam_reassigned: ArrowRightLeft,
    payment_due: CreditCard,
    payment_overdue: Receipt,
    payment_status: CreditCard,
    payment_refund: Receipt,
    payment_subscription: CalendarClock,
    payment_complaint: LifeBuoy,
    chat_message: MessageSquare,
    driver_zone_submission: FileText,
    driver_zone_job_alert: BriefcaseBusiness,
    driver_zone_legal_update: Scale,
    driver_zone_weekly_digest: Megaphone,
    school_weekly_report: ChartColumn,
    document_ready: FileText,
    announcement: Megaphone,
    system: Settings,
};

export const getNotificationIcon = (type: NotificationType): LucideIcon =>
    // The key is a closed NotificationType union, not user input, so the
    // object-injection rule is a false positive here.
    // eslint-disable-next-line security/detect-object-injection
    notificationIcons[type];
