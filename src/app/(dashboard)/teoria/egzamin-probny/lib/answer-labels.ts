import type { ExamAnswerKey } from '@/app/(dashboard)/teoria/lib/exam-session.types';
import {
    getAnswerTitle as getTheoryAnswerTitle,
    getReadableAnswer as getTheoryReadableAnswer,
    isBinaryAnswer as isTheoryBinaryAnswer,
} from '@/app/(dashboard)/teoria/lib/answer-options';

export const isBinaryAnswer = (answerKey: ExamAnswerKey): boolean =>
    isTheoryBinaryAnswer(answerKey);

export const getReadableAnswer = (answer: ExamAnswerKey | null): string =>
    getTheoryReadableAnswer(answer);

export const getAnswerTitle = (answer: ExamAnswerKey): string =>
    getTheoryAnswerTitle(answer);
