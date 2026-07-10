import { Bell } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components/ui';

export default function NotificationsScreen() {
    return (
        <Screen className="justify-center p-6">
            <EmptyState
                icon={Bell}
                title="Powiadomienia"
                description="Twoje powiadomienia pojawia sie tutaj wkrotce."
            />
        </Screen>
    );
}
