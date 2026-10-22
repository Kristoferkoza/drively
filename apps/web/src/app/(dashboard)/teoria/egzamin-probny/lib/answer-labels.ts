import {
    getAnswerTitle as getTheoryAnswerTitle,
    getReadableAnswer as getTheoryReadableAnswer,
    isBinaryAnswer as isTheoryBinaryAnswer,
} from '@/app/(dashboard)/teoria/lib/answer-options';
import type { TheoryAnswerKey } from '@/lib/theory/schemas';

export const isBinaryAnswer = (answerKey: TheoryAnswerKey): boolean =>
    isTheoryBinaryAnswer(answerKey);

export const getReadableAnswer = (answer: TheoryAnswerKey | null): string =>
    getTheoryReadableAnswer(answer);

export const getAnswerTitle = (answer: TheoryAnswerKey): string =>
    getTheoryAnswerTitle(answer);
