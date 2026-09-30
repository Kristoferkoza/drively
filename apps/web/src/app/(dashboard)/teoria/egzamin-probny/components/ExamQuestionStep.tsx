import type { useExamSession } from '../hooks/use-exam-session';
import { ExamQuestionCard } from './ExamQuestionCard';
import { ExamSessionHeader } from './ExamSessionHeader';

interface ExamQuestionStepProps {
    exam: ReturnType<typeof useExamSession>;
}

// The question on screen with both clocks, the same for a signed-in learner and a guest.
export const ExamQuestionStep = ({ exam }: ExamQuestionStepProps) => {
    const { session, currentQuestion } = exam;

    if (!session || !currentQuestion) {
        return null;
    }

    return (
        <>
            <ExamSessionHeader
                questionNumber={exam.questionNumber}
                totalQuestions={session.totalQuestions}
                scope={currentQuestion.scope}
                points={currentQuestion.points}
                phase={exam.phase}
                globalRemainingSeconds={exam.globalRemainingSeconds}
                phaseRemainingSeconds={exam.phaseRemainingSeconds}
                progress={exam.progress}
            />

            <ExamQuestionCard
                question={currentQuestion}
                phase={exam.phase}
                selectedAnswer={exam.selectedAnswer}
                canAnswer={exam.canAnswer}
                submitting={exam.submitting}
                error={exam.error}
                onSelectAnswer={exam.setSelectedAnswer}
                onClearAnswer={exam.clearSelectedAnswer}
                onSubmit={exam.submitAnswer}
            />
        </>
    );
};
