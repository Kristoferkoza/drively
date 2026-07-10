import { Zap } from 'lucide-react-native';

import { PracticeScreen } from '@/features/theory/PracticeScreen';
import {
    fetchQuickReviewQuestions,
    submitQuickReviewAnswer,
} from '@/features/theory/api';

// Szybka powtórka: 5 mixed questions, answered without feedback, then a summary.
export default function QuickReviewScreen() {
    return (
        <PracticeScreen
            title="Szybka powtórka"
            mode="summary"
            queryKeyPart="quick-review"
            fetchQuestions={fetchQuickReviewQuestions}
            submitAnswer={submitQuickReviewAnswer}
            emptyIcon={Zap}
            emptyTitle="Brak pytań"
            emptyDescription="Nie mamy teraz pytań do powtórki. Wróć później."
        />
    );
}
