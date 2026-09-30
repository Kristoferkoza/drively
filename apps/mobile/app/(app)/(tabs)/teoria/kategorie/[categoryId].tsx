import { useLocalSearchParams } from 'expo-router';

import { BookOpen } from 'lucide-react-native';

import { PracticeScreen } from '@/features/theory/PracticeScreen';
import {
    fetchCategoryQuestions,
    submitCategoryAnswer,
} from '@/features/theory/api';

// Per-category quiz: feedback mode, a question drops out once answered correctly
// (result.isCorrect). categoryId is bound into the fetch/submit calls; the
// shared PracticeScreen reads licenseCategory from the same route params.
export default function CategoryQuizScreen() {
    const params = useLocalSearchParams<{
        categoryId: string;
        name?: string;
    }>();
    const categoryId = params.categoryId;

    return (
        <PracticeScreen
            title={params.name || 'Kategoria'}
            mode="feedback"
            shouldDrop={(result) => result.isCorrect}
            queryKeyPart={`category-${categoryId}`}
            fetchQuestions={(code) => fetchCategoryQuestions(categoryId, code)}
            submitAnswer={(sourceQuestionId, answer, code) =>
                submitCategoryAnswer(categoryId, sourceQuestionId, answer, code)
            }
            emptyIcon={BookOpen}
            emptyTitle="Brak pytań"
            emptyDescription="Pytania tego tematu pochodzą z oficjalnej bazy i pojawią się po jej najbliższej aktualizacji. Do tego czasu wybierz inny temat."
        />
    );
}
