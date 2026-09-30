import { CircleCheck } from 'lucide-react-native';

import { PracticeScreen } from '@/features/theory/PracticeScreen';
import {
    fetchMistakeQuestions,
    submitMistakeAnswer,
} from '@/features/theory/api';

// Twoje błędy: re-answer previously-wrong questions with per-answer feedback; a
// question drops out of the queue once answered correctly (result.resolved).
export default function MistakesScreen() {
    return (
        <PracticeScreen
            title="Twoje błędy"
            mode="feedback"
            shouldDrop={(result) => result.resolved}
            queryKeyPart="mistakes"
            fetchQuestions={fetchMistakeQuestions}
            submitAnswer={submitMistakeAnswer}
            queueTotal={(summary) => summary.mistakesCount}
            emptyIcon={CircleCheck}
            emptyTitle="Brak błędów"
            emptyDescription="Nie masz teraz błędów do powtórki. Świetna robota!"
        />
    );
}
