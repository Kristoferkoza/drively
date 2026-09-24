import 'server-only';

import { z } from 'zod';

import type { theoryAnswerKeySchema } from '@/lib/theory/schemas';
import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryQuestionSchema } from './schemas';

const mistakeQuestionSchema = theoryQuestionSchema.extend({
    lastAnsweredAt: z.string().min(1).optional(),
});

const mistakeQuestionListSchema = z.array(mistakeQuestionSchema);

export type MistakeQuestion = z.infer<typeof mistakeQuestionSchema>;
export type AnswerKey = z.infer<typeof theoryAnswerKeySchema>;

export const getMistakeQuestions = async (
    licenseCategoryCode: string,
): Promise<MistakeQuestion[]> => {
    return query(theoryApiPaths.mistakes.format(), mistakeQuestionListSchema, {
        params: { licenseCategory: licenseCategoryCode },
        fallback: [],
        fallbackStatuses: [403, 404],
    });
};
