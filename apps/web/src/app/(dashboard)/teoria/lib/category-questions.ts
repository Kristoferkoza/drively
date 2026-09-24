import 'server-only';

import { z } from 'zod';

import type { theoryAnswerKeySchema } from '@/lib/theory/schemas';
import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from './categories';
import { theoryQuestionSchema } from './schemas';

const categoryQuestionSchema = theoryQuestionSchema.extend({
    category: theoryModuleIdSchema,
    topic: z.string(),
    is_active: z.boolean(),
});

const categoryQuestionListSchema = z.array(categoryQuestionSchema);

export type AnswerKey = z.infer<typeof theoryAnswerKeySchema>;
export type TheoryCategoryQuestion = z.infer<typeof categoryQuestionSchema>;

export interface TheoryCategoryQuestionsResult {
    questions: TheoryCategoryQuestion[];
    errorMessage?: string;
}

export const getTheoryCategoryQuestions = async (
    categoryId: string,
    licenseCategoryCode: string,
): Promise<TheoryCategoryQuestionsResult> => {
    const questions = await query(
        theoryApiPaths.categoryQuestions.format({ categoryId }),
        categoryQuestionListSchema,
        {
            params: { licenseCategory: licenseCategoryCode },
            nullableStatuses: [403, 404],
        },
    );

    if (!questions) {
        return {
            questions: [],
            errorMessage:
                'Nie udało się pobrać pytań z tej kategorii. Odśwież stronę albo spróbuj ponownie za chwilę.',
        };
    }

    return { questions };
};
