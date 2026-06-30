import type { LucideIcon } from 'lucide-react';

import type { WorkPermissions } from '@/lib/work-permissions';

export type SchoolAreaKey =
    | 'school'
    | 'operations'
    | 'lessons'
    | 'students'
    | 'staff'
    | 'vehicles'
    | 'finances'
    | 'quality';

export type SchoolProfileTabKey =
    | 'data'
    | 'workingHours'
    | 'organization'
    | 'preferences'
    | 'calendar'
    | 'announcements'
    | 'mySchedule'
    | 'vacations'
    | 'extraAvailability';

export type SchoolOperationTabKey =
    | 'todo'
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

export type SchoolStudentTabKey =
    | 'active'
    | 'waitingInstructor'
    | 'documents'
    | 'exams';

export type SchoolStaffTabKey = 'team' | 'requests';
export type SchoolVehicleTabKey = 'fleet' | 'availability' | 'service';
export type SchoolFinanceTabKey =
    | 'overview'
    | 'payments'
    | 'settlements'
    | 'offer';
export type SchoolQualityTabKey = 'reviews' | 'pending' | 'passRate';

export interface SchoolAreaDefinition {
    key: SchoolAreaKey;
    title: string;
    description: string;
    icon: LucideIcon;
    href: (schoolUuid: string, permissions: WorkPermissions) => string;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolTabDefinition<TKey extends string> {
    key: TKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
    canAccess: (permissions: WorkPermissions) => boolean;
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
