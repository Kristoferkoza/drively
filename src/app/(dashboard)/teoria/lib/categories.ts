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
    category: z.literal('B'),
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

const toTheoryModule = (
    category: z.infer<typeof theoryCategorySchema>,
): TheoryModule => ({
    ...category,
    icon: CATEGORY_ICONS[category.id],
    iconColor: category.iconColor as BgIconColor,
});

export const getTheoryCategories = async (): Promise<TheoryModule[]> => {
    try {
        const response = await api.get('/api/v1/theory/categories/');
        if (!response.ok) return [];

        const raw = await response.json();
        return theoryCategoryListSchema.parse(raw).map(toTheoryModule);
    } catch (error) {
        console.error('[getTheoryCategories] API error:', error);
        return [];
    }
};
