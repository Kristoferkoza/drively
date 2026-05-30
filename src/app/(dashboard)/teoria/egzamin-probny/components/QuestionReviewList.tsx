import type { QuestionReviewItem } from '../lib/result-review';
import { QuestionReviewListItem } from './QuestionReviewListItem';

interface QuestionReviewListProps {
    items: QuestionReviewItem[];
    selectedQuestionId: string | null;
    onSelectQuestion: (questionId: string) => void;
}

export const QuestionReviewList = ({
    items,
    selectedQuestionId,
    onSelectQuestion,
}: QuestionReviewListProps) => (
    <nav
        className="custom-scrollbar flex gap-2 overflow-x-auto p-1 lg:grid lg:max-h-160 lg:overflow-y-auto lg:px-0"
        aria-label="Lista pytań z egzaminu próbnego"
    >
        {items.map((item) => (
            <QuestionReviewListItem
                key={item.question.id}
                item={item}
                isSelected={selectedQuestionId === item.question.id}
                onSelect={() => onSelectQuestion(item.question.id)}
            />
        ))}
    </nav>
);
