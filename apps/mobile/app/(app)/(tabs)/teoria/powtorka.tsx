import { Zap } from 'lucide-react-native';

import { PracticeScreen } from '@/features/theory/PracticeScreen';
import {
    fetchQuickReviewQuestions,
    submitQuickReviewAnswer,
} from '@/features/theory/api';
import { sample, type OfflineCatalog } from '@/features/theory/offline/catalog';

// Szybka powtórka: 5 mixed questions, answered without feedback, then a summary.

// The same batch size the quick-review endpoint serves, so the drill is the same
// drill whether or not the phone has a network.
const QUICK_REVIEW_QUESTIONS = 5;

// Straight off the top of the downloaded catalog: the online endpoint weighs
// questions the learner has not seen, which is a record only the server keeps.
const drawOffline = (catalog: OfflineCatalog) =>
    sample(catalog.questions, QUICK_REVIEW_QUESTIONS);

export default function QuickReviewScreen() {
    return (
        <PracticeScreen
            title="Szybka powtórka"
            mode="summary"
            queryKeyPart="quick-review"
            fetchQuestions={fetchQuickReviewQuestions}
            submitAnswer={submitQuickReviewAnswer}
            drawOffline={drawOffline}
            offerMistakes
            emptyIcon={Zap}
            emptyTitle="Brak pytań"
            emptyDescription="Nie mamy teraz pytań do powtórki. Wróć później."
        />
    );
}
