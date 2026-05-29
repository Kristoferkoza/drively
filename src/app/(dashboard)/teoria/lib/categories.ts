import 'server-only';

import { Car, HeartPulse, Signpost, Wrench, type LucideIcon } from 'lucide-react';
import { z } from 'zod';

import { api } from '@/server';

import type { BgIconColor } from '@/components/BgIcon';

import type { TheoryModule, TheoryModuleId } from './types';

export const theoryModuleIdSchema = z.enum([
    'road-rules',
    'driving-technique',
    'vehicle-maintenance',
    'accident-and-first-aid',
]);

const bgIconColorSchema = z.enum(['blue', 'purple', 'yellow', 'red', 'green', 'gray']);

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
    'road-rules': Signpost,
    'driving-technique': Car,
    'vehicle-maintenance': Wrench,
    'accident-and-first-aid': HeartPulse,
};

const CATEGORY_SLUGS: Record<TheoryModuleId, string> = {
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
    icon: CATEGORY_ICONS[category.id],
    iconColor: category.iconColor as BgIconColor,
});

export const getTheoryCategories = async (
    licenseCategoryCode: string,
): Promise<TheoryModule[]> => {
    try {
        const response = await api.get('/api/v1/theory/categories/', {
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
