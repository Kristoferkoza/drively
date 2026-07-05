import 'server-only';

import { z } from 'zod';

import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryQuestionMediaSchema } from './media';
import { getTheoryLang } from './theory-locale';

const answerKeySchema = z.enum(['TAK', 'NIE', 'A', 'B', 'C']);

const mistakeQuestionSchema = z.object({
    id: z.number(),
    sourceQuestionId: z.string().min(1),
    scope: z.enum(['basic', 'specialist']),
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: z.string().min(1),
    options: z.array(
        z.object({
            key: answerKeySchema,
            label: z.string().min(1),
        }),
    ),
    media: theoryQuestionMediaSchema.nullable().optional(),
    lastAnsweredAt: z.string().min(1).optional(),
});

export const mistakeQuestionListSchema = z.array(mistakeQuestionSchema);

export type MistakeQuestion = z.infer<typeof mistakeQuestionSchema>;
export type AnswerKey = z.infer<typeof answerKeySchema>;

export const getMistakeQuestions = async (
    licenseCategoryCode: string,
): Promise<MistakeQuestion[]> => {
    const lang = await getTheoryLang();

    return query(theoryApiPaths.mistakes.format(), mistakeQuestionListSchema, {
        params: {
            license_category: licenseCategoryCode,
            ...(lang ? { lang } : {}),
        },
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
};
