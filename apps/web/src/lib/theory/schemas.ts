import { z } from 'zod';

// The five answer keys of the state theory exam are statutory, so widening
// the union would only hide a catalogue defect.
export const theoryAnswerKeySchema = z.enum(['YES', 'NO', 'A', 'B', 'C']);

export type TheoryAnswerKey = z.infer<typeof theoryAnswerKeySchema>;

export const theoryQuestionScopeSchema = z.enum(['basic', 'specialist']);

// A learner's answer to one exam question, as both the guest and the signed-in
// route accept it; no answer means the question was skipped.
export const examAnswerRequestSchema = z.object({
    questionId: z.string().min(1),
    selectedAnswer: theoryAnswerKeySchema.nullable().optional(),
});
