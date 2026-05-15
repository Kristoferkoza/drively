import type { ExamAnswerKey } from '@/app/(dashboard)/teoria/lib/exam-session.types';

export const isBinaryAnswer = (answerKey: ExamAnswerKey) =>
    answerKey === 'TAK' || answerKey === 'NIE';

export const getReadableAnswer = (answer: ExamAnswerKey | null) => {
    if (!answer) return 'Brak odpowiedzi';

    if (answer === 'TAK') return 'Tak';

    if (answer === 'NIE') return 'Nie';

    return answer;
};

export const getAnswerTitle = (answer: ExamAnswerKey) => {
    if (isBinaryAnswer(answer)) {
        return getReadableAnswer(answer);
    }

    return `Wariant ${answer}`;
};
