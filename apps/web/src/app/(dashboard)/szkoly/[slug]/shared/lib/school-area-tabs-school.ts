import {
    Building2,
    CalendarDays,
    CalendarRange,
    CarFront,
    Clock,
    FileText,
    Gauge,
    Image as ImageIcon,
    Megaphone,
    MessageSquareText,
    Percent,
    SlidersHorizontal,
    UserCog,
    UserPlus,
    Wrench,
} from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import {
    canAccessMyAvailability,
    canAccessPendingStaffRequests,
    canAccessQualityArea,
    canAccessSchoolCalendar,
    canAccessSchoolProfileArea,
    canAccessSchoolSettings,
    canAccessSchoolWorkingHours,
    canAccessStaffArea,
    canAccessVehicleArea,
} from './school-area-navigation-access';
import type {
    SchoolProfileTabDefinition,
    SchoolQualityTabDefinition,
    SchoolStaffTabDefinition,
    SchoolVehicleTabDefinition,
} from './school-area-navigation-types';

export const schoolProfileTabDefinitions: SchoolProfileTabDefinition[] = [
    {
        key: 'data',
        value: 'dane',
        label: 'Dane szkoły',
        icon: FileText,
        href: (schoolSlug) => schoolRoutes.schoolData.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'media',
        value: 'zdjecia',
        label: 'Logo i zdjęcia',
        icon: ImageIcon,
        href: (schoolSlug) => schoolRoutes.schoolMedia.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'workingHours',
        value: 'godziny-pracy',
        label: 'Godziny pracy',
        icon: CalendarDays,
        href: (schoolSlug) =>
            schoolRoutes.schoolWorkingHours.format({ schoolSlug }),
        canAccess: canAccessSchoolWorkingHours,
    },
    {
        key: 'branches',
        value: 'oddzialy',
        label: 'Oddziały',
        icon: Building2,
        href: (schoolSlug) =>
            schoolRoutes.schoolBranches.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'organization',
        value: 'organizacja',
        label: 'Organizacja',
        icon: Building2,
        href: (schoolSlug) =>
            schoolRoutes.schoolOrganization.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'preferences',
        value: 'preferencje',
        label: 'Preferencje',
        icon: SlidersHorizontal,
        href: (schoolSlug) =>
            schoolRoutes.schoolPreferences.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'calendar',
        value: 'kalendarz',
        label: 'Kalendarz',
        icon: CalendarRange,
        href: (schoolSlug) =>
            schoolRoutes.schoolCalendar.format({ schoolSlug }),
        canAccess: canAccessSchoolCalendar,
    },
    {
        key: 'announcements',
        value: 'ogloszenia',
        label: 'Ogłoszenia',
        icon: Megaphone,
        href: (schoolSlug) => schoolRoutes.announcements.format({ schoolSlug }),
        canAccess: canAccessSchoolProfileArea,
    },
    {
        key: 'mySchedule',
        value: 'moj-grafik',
        label: 'Grafik i dostępność',
        icon: Clock,
        href: (schoolSlug) => schoolRoutes.mySchedule.format({ schoolSlug }),
        canAccess: canAccessMyAvailability,
    },
];

export const schoolStaffTabDefinitions: SchoolStaffTabDefinition[] = [
    {
        key: 'team',
        value: '',
        label: 'Zespół',
        icon: UserCog,
        href: (schoolSlug) => schoolRoutes.staff.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessStaffArea,
    },
    {
        key: 'requests',
        value: 'oczekujacy',
        label: 'Zgłoszenia',
        icon: UserPlus,
        href: (schoolSlug) => schoolRoutes.staffRequests.format({ schoolSlug }),
        canAccess: canAccessPendingStaffRequests,
    },
    {
        key: 'workload',
        value: 'obciazenie',
        label: 'Obciążenie',
        icon: Gauge,
        href: (schoolSlug) => schoolRoutes.staffWorkload.format({ schoolSlug }),
        canAccess: canAccessStaffArea,
    },
];

export const schoolVehicleTabDefinitions: SchoolVehicleTabDefinition[] = [
    {
        key: 'fleet',
        value: '',
        label: 'Flota',
        icon: CarFront,
        href: (schoolSlug) => schoolRoutes.vehicles.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'availability',
        value: 'dostepnosc',
        label: 'Dostępność',
        icon: CalendarDays,
        href: (schoolSlug) =>
            schoolRoutes.vehiclesTab.format({
                schoolSlug,
                tab: 'dostepnosc',
            }),
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'service',
        value: 'serwis',
        label: 'Serwis',
        icon: Wrench,
        href: (schoolSlug) =>
            schoolRoutes.vehiclesTab.format({ schoolSlug, tab: 'serwis' }),
        canAccess: canAccessVehicleArea,
    },
];

export const schoolQualityTabDefinitions: SchoolQualityTabDefinition[] = [
    {
        key: 'reviews',
        value: '',
        label: 'Opinie',
        icon: MessageSquareText,
        href: (schoolSlug) => schoolRoutes.reviews.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessQualityArea,
    },
    {
        key: 'passRate',
        value: 'zdawalnosc',
        label: 'Zdawalność',
        icon: Percent,
        href: (schoolSlug) =>
            schoolRoutes.reviewsTab.format({ schoolSlug, tab: 'zdawalnosc' }),
        canAccess: canAccessQualityArea,
    },
];
