import 'server-only';

import { z } from 'zod';

import type { theoryAnswerKeySchema } from '@/lib/theory/schemas';
import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from './categories';
import { theoryQuestionSchema } from './schemas';

const quickReviewQuestionSchema = theoryQuestionSchema.extend({
    category: theoryModuleIdSchema,
    topic: z.string(),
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
            params: { licenseCategory: licenseCategoryCode },
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};
