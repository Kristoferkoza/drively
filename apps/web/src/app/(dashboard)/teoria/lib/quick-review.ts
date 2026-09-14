import 'server-only';

import { z } from 'zod';

import {
    theoryAnswerKeySchema,
    theoryQuestionScopeSchema,
} from '@/lib/theory/schemas';
import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from './categories';
import { theoryQuestionMediaSchema } from './media';

const quickReviewQuestionSchema = z.object({
    id: z.number(),
    sourceQuestionId: z.string().min(1),
    scope: theoryQuestionScopeSchema,
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    category: theoryModuleIdSchema,
    topic: z.string(),
    text: z.string().min(1),
    options: z.array(
        z.object({
            key: theoryAnswerKeySchema,
            label: z.string().min(1),
        }),
    ),
    media: theoryQuestionMediaSchema.nullable().optional(),
});

const quickReviewQuestionListSchema = z.array(quickReviewQuestionSchema);

export type QuickReviewAnswerKey = z.infer<typeof theoryAnswerKeySchema>;
export type QuickReviewQuestion = z.infer<typeof quickReviewQuestionSchema>;

export const getQuickReviewQuestions = async (
    licenseCategoryCode: string,
): Promise<QuickReviewQuestion[]> => {
    return query(
        theoryApiPaths.quickReview.format(),
        quickReviewQuestionListSchema,
        {
            params: { license_category: licenseCategoryCode },
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};
