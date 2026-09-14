import { z } from 'zod';

// The five answer keys of the state theory exam are statutory, so widening
// the union would only hide a catalogue defect.
export const theoryAnswerKeySchema = z.enum(['YES', 'NO', 'A', 'B', 'C']);

export const theoryQuestionScopeSchema = z.enum(['basic', 'specialist']);
