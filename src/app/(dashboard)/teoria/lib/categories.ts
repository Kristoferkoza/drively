import 'server-only';

import {
    BadgeCheck,
    Car,
    FileText,
    Gauge,
    HeartPulse,
    Route,
    ShieldCheck,
    Signpost,
    TrafficCone,
    Wrench,
    type LucideIcon,
} from 'lucide-react';
import { z } from 'zod';

import type { BgIconColor } from '@/components/BgIcon';

import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import type { TheoryModule, TheoryModuleId } from './types';

export const theoryModuleIdSchema = z.enum([
    'road-signs-and-signals',
    'right-of-way',
    'speed-and-distance',
    'traffic-manoeuvres',
    'driver-obligations',
    'road-rules',
    'driving-technique',
    'vehicle-maintenance',
    'accident-and-first-aid',
]);

const bgIconColorSchema = z.enum([
    'blue',
    'purple',
    'yellow',
    'red',
    'green',
    'gray',
]);

const theoryCategorySchema = z.object({
    id: theoryModuleIdSchema,
    category: z.string().min(1),
    slug: z.string().min(1).optional(),
    order: z.number().int().positive(),
    name: z.string().min(1),
    description: z.string().min(1),
    iconColor: bgIconColorSchema,
    completedQuestions: z.number().int().nonnegative(),
    totalQuestions: z.number().int().nonnegative(),
    tags: z.array(z.string()),
    topics: z.array(z.string()),
});

const theoryCategoryListSchema = z.array(theoryCategorySchema);

const CATEGORY_ICONS: Record<TheoryModuleId, LucideIcon> = {
    'road-signs-and-signals': Signpost,
    'right-of-way': ShieldCheck,
    'speed-and-distance': Gauge,
    'traffic-manoeuvres': Route,
    'driver-obligations': FileText,
    'road-rules': TrafficCone,
    'driving-technique': Car,
    'vehicle-maintenance': Wrench,
    'accident-and-first-aid': HeartPulse,
};

const CATEGORY_SLUGS: Record<TheoryModuleId, string> = {
    'road-signs-and-signals': 'znaki-i-sygnaly-drogowe',
    'right-of-way': 'pierwszenstwo-przejazdu',
    'speed-and-distance': 'predkosc-i-odstep',
    'traffic-manoeuvres': 'manewry-w-ruchu-drogowym',
    'driver-obligations': 'obowiazki-kierowcy',
    'road-rules': 'przepisy-ruchu-drogowego',
    'driving-technique': 'technika-kierowania-pojazdem',
    'vehicle-maintenance': 'budowa-pojazdu-i-obsluga-techniczna',
    'accident-and-first-aid': 'wypadek-i-pierwsza-pomoc',
};

export const getTheoryCategoryHref = (category: TheoryModule): string =>
    `/teoria/kategorie/${category.slug}`;

export const findTheoryCategoryByRouteParam = (
    categories: TheoryModule[],
    routeParam: string,
): TheoryModule | undefined => {
    const normalizedRouteParam = decodeURIComponent(routeParam);

    return categories.find(
        (category) =>
            category.id === normalizedRouteParam ||
            category.slug === normalizedRouteParam,
    );
};

const toTheoryModule = (
    category: z.infer<typeof theoryCategorySchema>,
): TheoryModule => ({
    ...category,
    slug: category.slug ?? CATEGORY_SLUGS[category.id],
    icon: CATEGORY_ICONS[category.id] ?? BadgeCheck,
    iconColor: category.iconColor as BgIconColor,
});

export const getTheoryCategories = async (
    licenseCategoryCode: string,
): Promise<TheoryModule[]> => {
    try {
        const response = await api.get(theoryApiPaths.categories.format(), {
            license_category: licenseCategoryCode,
        });
        if (!response.ok) return [];

        const raw = await response.json();
        return theoryCategoryListSchema.parse(raw).map(toTheoryModule);
    } catch (error) {
        console.error('[getTheoryCategories] API error:', error);
        return [];
    }
};
