import { House } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components/ui';

export default function HomeScreen() {
    return (
        <Screen className="justify-center p-6">
            <EmptyState
                icon={House}
                title="Strona glowna"
                description="Twoj pulpit pojawi sie tutaj wkrotce."
            />
        </Screen>
    );
}
