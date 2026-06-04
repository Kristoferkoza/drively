import 'server-only';

import { z } from 'zod';

import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from './categories';
import { theoryQuestionMediaSchema } from './media';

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
    media: theoryQuestionMediaSchema.nullable().optional(),
    is_active: z.boolean(),
});

const categoryQuestionListSchema = z.array(categoryQuestionSchema);

export type AnswerKey = z.infer<typeof answerKeySchema>;
export type TheoryCategoryQuestion = z.infer<typeof categoryQuestionSchema>;

export interface TheoryCategoryQuestionsResult {
    questions: TheoryCategoryQuestion[];
    errorMessage?: string;
}

export const getTheoryCategoryQuestions = async (
    categoryId: string,
    licenseCategoryCode: string,
): Promise<TheoryCategoryQuestionsResult> => {
    try {
        const response = await api.get(
            theoryApiPaths.categoryQuestions.format({ categoryId }),
            { license_category: licenseCategoryCode },
        );
        if (!response.ok) {
            return {
                questions: [],
                errorMessage:
                    'Nie udało się pobrać pytań z tej kategorii. Odśwież stronę albo spróbuj ponownie za chwilę.',
            };
        }

        const raw = await response.json();
        const parsed = categoryQuestionListSchema.safeParse(raw);

        if (!parsed.success) {
            console.error(
                '[getTheoryCategoryQuestions] Invalid API response:',
                parsed.error,
            );
            return {
                questions: [],
                errorMessage:
                    'Backend zwrócił nieprawidłowy format pytań z kategorii.',
            };
        }

        return { questions: parsed.data };
    } catch (error) {
        console.error('[getTheoryCategoryQuestions] API error:', error);
        return {
            questions: [],
            errorMessage:
                'Nie udało się połączyć z backendem podczas pobierania pytań z kategorii.',
        };
    }
};
