import 'server-only';

import { z } from 'zod';

import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from './categories';
import { theoryQuestionMediaSchema } from './media';

const answerKeySchema = z.enum(['TAK', 'NIE', 'A', 'B', 'C']);

const quickReviewQuestionSchema = z.object({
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
    media: theoryQuestionMediaSchema.nullable().optional(),
});

const quickReviewQuestionListSchema = z.array(quickReviewQuestionSchema);

export type QuickReviewAnswerKey = z.infer<typeof answerKeySchema>;
export type QuickReviewQuestion = z.infer<typeof quickReviewQuestionSchema>;

export const getQuickReviewQuestions = async (
    licenseCategoryCode: string,
): Promise<QuickReviewQuestion[]> => {
    try {
        const response = await api.get(theoryApiPaths.quickReview.format(), {
            license_category: licenseCategoryCode,
        });
        if (!response.ok) return [];

        const raw = await response.json();
        return quickReviewQuestionListSchema.parse(raw);
    } catch (error) {
        console.error('[getQuickReviewQuestions] API error:', error);
        return [];
    }
};
