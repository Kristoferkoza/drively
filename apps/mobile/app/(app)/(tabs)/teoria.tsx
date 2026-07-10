import { GraduationCap } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components/ui';

export default function TheoryScreen() {
    return (
        <Screen className="justify-center p-6">
            <EmptyState
                icon={GraduationCap}
                title="Teoria"
                description="Nauka teorii pojawi sie tutaj wkrotce."
            />
        </Screen>
    );
}
