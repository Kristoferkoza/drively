import { z } from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

/**
 * Steps the learner took outside the product.
 *
 * Deliberately separate from course readiness: readiness is what the school
 * states and it gates the exam, a declaration is what the learner remembers and
 * it gates nothing.
 */
export const learnerDeclarationKindSchema = z.enum([
    'MEDICAL_BOOKED',
    'PKK_APPLIED',
    'WORD_BOOKED',
    'DOCUMENT_COLLECTED',
]);

export type LearnerDeclarationKind = z.infer<
    typeof learnerDeclarationKindSchema
>;

export const learnerDeclarationSchema = z.object({
    uuid: z.uuid(),
    kind: learnerDeclarationKindSchema,
    kindLabel: z.string(),
    happenedOn: dateSchema,
    note: z.string(),
});

export const learnerDeclarationsResponseSchema = z.object({
    items: z.array(learnerDeclarationSchema),
});

export type LearnerDeclaration = z.infer<typeof learnerDeclarationSchema>;

/** Which roadmap step each declaration belongs under. */
export const DECLARATION_STEP_IDS: Record<LearnerDeclarationKind, string> = {
    MEDICAL_BOOKED: 'formalities',
    PKK_APPLIED: 'formalities',
    WORD_BOOKED: 'exam',
    DOCUMENT_COLLECTED: 'after-passing',
};

export const DECLARATION_LABELS: Record<LearnerDeclarationKind, string> = {
    MEDICAL_BOOKED: 'Umówiłem badanie lekarskie',
    PKK_APPLIED: 'Złożyłem wniosek o PKK',
    WORD_BOOKED: 'Zapisałem się na egzamin w WORD',
    DOCUMENT_COLLECTED: 'Odebrałem dokument w urzędzie',
};

export const learnerDeclarationFormSchema = z.object({
    happenedOn: z
        .string()
        .trim()
        .min(1, 'Podaj datę.')
        .refine((value) => z.iso.date().safeParse(value).success, {
            message: 'Podaj poprawną datę.',
        }),
    note: z
        .string()
        .trim()
        .max(500, 'Notatka może mieć maksymalnie 500 znaków.')
        .default(''),
});
