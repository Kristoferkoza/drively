import 'server-only';

import { z } from 'zod';

import {
    theoryAnswerKeySchema,
    theoryQuestionScopeSchema,
} from '@/lib/theory/schemas';
import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryQuestionMediaSchema } from './media';

const mistakeQuestionSchema = z.object({
    id: z.number(),
    sourceQuestionId: z.string().min(1),
    scope: theoryQuestionScopeSchema,
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: z.string().min(1),
    options: z.array(
        z.object({
            key: theoryAnswerKeySchema,
            label: z.string().min(1),
        }),
    ),
    media: theoryQuestionMediaSchema.nullable().optional(),
    lastAnsweredAt: z.string().min(1).optional(),
});

const mistakeQuestionListSchema = z.array(mistakeQuestionSchema);

export type MistakeQuestion = z.infer<typeof mistakeQuestionSchema>;
export type AnswerKey = z.infer<typeof theoryAnswerKeySchema>;

export const getMistakeQuestions = async (
    licenseCategoryCode: string,
): Promise<MistakeQuestion[]> => {
    return query(theoryApiPaths.mistakes.format(), mistakeQuestionListSchema, {
        params: { license_category: licenseCategoryCode },
        fallback: [],
        fallbackStatuses: [403, 404],
    });
};
