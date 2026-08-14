import type { LucideIcon } from 'lucide-react';

import type { SchoolPolicy } from '@/lib/work-permissions';

export type SchoolAreaKey =
    | 'school'
    | 'operations'
    | 'lessons'
    | 'students'
    | 'messages'
    | 'staff'
    | 'vehicles'
    | 'finances'
    | 'quality'
    | 'analytics';

type SchoolProfileTabKey =
    | 'data'
    | 'media'
    | 'workingHours'
    | 'organization'
    | 'branches'
    | 'preferences'
    | 'calendar'
    | 'announcements'
    | 'mySchedule';

export type SchoolOperationTabKey =
    | 'todo'
    | 'inbox'
    | 'authorityReports'
    | 'studentLeads'
    | 'trainingRegister'
    | 'officeTasks'
    | 'queue'
    | 'firstLesson'
    | 'proposals'
    | 'lessonSettlements';

export type SchoolLessonTabKey =
    | 'overview'
    | 'upcoming'
    | 'calendar'
    | 'settlements'
    | 'history'
    | 'outstandingDocs';

type SchoolStudentTabKey =
    | 'active'
    | 'waitingInstructor'
    | 'theory'
    | 'documents'
    | 'exams'
    | 'export';

type SchoolStaffTabKey = 'team' | 'requests' | 'workload';
type SchoolVehicleTabKey = 'fleet' | 'availability' | 'service';
type SchoolFinanceTabKey =
    | 'overview'
    | 'payments'
    | 'settlements'
    | 'instructorPayouts'
    | 'pricing'
    | 'services'
    | 'serviceOrders';
type SchoolQualityTabKey = 'reviews' | 'passRate';

// SHELL-01: what a module IS (key, order, label, who reaches it) comes from the
// backend registry; the web owns only how to draw and where to send it.
export interface SchoolAreaPresentation {
    icon: LucideIcon;
    href: (schoolSlug: string, policy: SchoolPolicy) => string;
}

export interface SchoolAreaDefinition extends SchoolAreaPresentation {
    key: SchoolAreaKey;
    title: string;
    description: string;
}

export interface SchoolTabDefinition<TKey extends string> {
    key: TKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolSlug: string) => string;
    exact?: boolean;
    canAccess: (policy: SchoolPolicy) => boolean;
}

export type SchoolProfileTabDefinition =
    SchoolTabDefinition<SchoolProfileTabKey>;
export type SchoolOperationTabDefinition =
    SchoolTabDefinition<SchoolOperationTabKey>;
export type SchoolLessonTabDefinition = SchoolTabDefinition<SchoolLessonTabKey>;
export type SchoolStudentTabDefinition =
    SchoolTabDefinition<SchoolStudentTabKey>;
export type SchoolStaffTabDefinition = SchoolTabDefinition<SchoolStaffTabKey>;
export type SchoolVehicleTabDefinition =
    SchoolTabDefinition<SchoolVehicleTabKey>;
export type SchoolFinanceTabDefinition =
    SchoolTabDefinition<SchoolFinanceTabKey>;
export type SchoolQualityTabDefinition =
    SchoolTabDefinition<SchoolQualityTabKey>;
