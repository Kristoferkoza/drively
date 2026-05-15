import type { MockExamAnswerKey } from '@/app/(dashboard)/teoria/lib/mock-exam.types';

export const isBinaryAnswer = (answerKey: MockExamAnswerKey) =>
    answerKey === 'TAK' || answerKey === 'NIE';

export const getReadableAnswer = (answer: MockExamAnswerKey | null) => {
    if (!answer) return 'Brak odpowiedzi';

    if (answer === 'TAK') return 'Tak';

    if (answer === 'NIE') return 'Nie';

    return answer;
};

export const getAnswerTitle = (answer: MockExamAnswerKey) => {
    if (isBinaryAnswer(answer)) {
        return getReadableAnswer(answer);
    }

    return `Wariant ${answer}`;
};
