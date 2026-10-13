import {
    Building2,
    CalendarDays,
    CarFront,
    ChartColumn,
    ClipboardList,
    MessageCircle,
    Star,
    UserCog,
    Users,
    WalletCards,
} from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import {
    getDefaultFinanceAreaHref,
    getDefaultOperationsAreaHref,
    getDefaultSchoolProfileAreaHref,
    getDefaultStudentAreaHref,
} from './school-area-navigation-access';
import type {
    SchoolAreaKey,
    SchoolAreaPresentation,
} from './school-area-navigation-types';

// Web presentation only: label, description, order and who reaches a module come
// from the payload, so adding one is an entry in `apps/schools/modules.py` plus
// a line here for the route.
export const schoolAreaPresentation: Record<
    SchoolAreaKey,
    SchoolAreaPresentation
> = {
    school: {
        icon: Building2,
        href: (schoolSlug, policy) =>
            getDefaultSchoolProfileAreaHref(schoolSlug, policy),
    },
    operations: {
        icon: ClipboardList,
        href: (schoolSlug, policy) =>
            getDefaultOperationsAreaHref(schoolSlug, policy),
    },
    lessons: {
        icon: CalendarDays,
        href: (schoolSlug) => schoolRoutes.lessons.format({ schoolSlug }),
    },
    students: { icon: Users, href: getDefaultStudentAreaHref },
    messages: {
        icon: MessageCircle,
        href: (schoolSlug) => schoolRoutes.messages.format({ schoolSlug }),
    },
    staff: {
        icon: UserCog,
        href: (schoolSlug) => schoolRoutes.staff.format({ schoolSlug }),
    },
    vehicles: {
        icon: CarFront,
        href: (schoolSlug) => schoolRoutes.vehicles.format({ schoolSlug }),
    },
    finances: { icon: WalletCards, href: getDefaultFinanceAreaHref },
    quality: {
        icon: Star,
        href: (schoolSlug) => schoolRoutes.reviews.format({ schoolSlug }),
    },
    analytics: {
        icon: ChartColumn,
        href: (schoolSlug) => schoolRoutes.analytics.format({ schoolSlug }),
    },
};
