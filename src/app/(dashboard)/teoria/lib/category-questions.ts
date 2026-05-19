import 'server-only';

import { z } from 'zod';

import { api } from '@/server';

import { theoryModuleIdSchema } from './categories';

const answerKeySchema = z.enum(['TAK', 'NIE', 'A', 'B', 'C']);

const categoryQuestionSchema = z.object({
    id: z.number(),
    sourceQuestionId: z.string().min(1),
    scope: z.enum(['basic', 'specialist']),
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    category: theoryModuleIdSchema,
    topic: z.string(),
    text: z.string().min(1),
    options: z.array(
        z.object({
            key: answerKeySchema,
            label: z.string().min(1),
        }),
    ),
    is_active: z.boolean(),
});

const categoryQuestionListSchema = z.array(categoryQuestionSchema);

export type AnswerKey = z.infer<typeof answerKeySchema>;
export type TheoryCategoryQuestion = z.infer<typeof categoryQuestionSchema>;

export const getTheoryCategoryQuestions = async (
    categoryId: string,
): Promise<TheoryCategoryQuestion[]> => {
    try {
        const response = await api.get(
            `/api/v1/theory/categories/${categoryId}/questions/`,
        );
        if (!response.ok) return [];

        const raw = await response.json();
        return categoryQuestionListSchema.parse(raw);
    } catch (error) {
        console.error('[getTheoryCategoryQuestions] API error:', error);
        return [];
    }
};
