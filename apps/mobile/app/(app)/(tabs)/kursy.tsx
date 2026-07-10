import { BookOpen } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components/ui';

export default function CoursesScreen() {
    return (
        <Screen className="justify-center p-6">
            <EmptyState
                icon={BookOpen}
                title="Moje kursy"
                description="Twoje kursy pojawia sie tutaj wkrotce."
            />
        </Screen>
    );
}
