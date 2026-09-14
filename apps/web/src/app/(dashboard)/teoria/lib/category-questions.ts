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

const categoryQuestionSchema = z.object({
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
            params: { license_category: licenseCategoryCode },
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
