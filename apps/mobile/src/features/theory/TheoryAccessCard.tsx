import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';

import { type TheoryAccess } from './api';

// The paywall status card on the theory hub (mirrors the web TheoryAccessCard).
// Unlocked -> a success banner. Locked -> the remaining free daily exam count
// plus an upsell note.
//
// ponytail: the web CTA links to /platnosci/cennik to buy; the mobile app has no
// checkout screen yet (and no configured web origin to deep-link to), so the
// upsell is informational for now. Wire a checkout / web link when mobile
// payments land.
export function TheoryAccessCard({ access }: { access: TheoryAccess }) {
    if (access.hasTheoryAccess) {
        return (
            <Card className="gap-2">
                <Badge variant="success">Pełny dostęp do teorii aktywny</Badge>
                <Text className="text-dense text-muted-foreground">
                    Masz nielimitowaną naukę teorii i egzaminy próbne.
                </Text>
            </Card>
        );
    }

    // The web caps the displayed free count at 1 (one free mock exam per day).
    const remaining = Math.min(access.freeExamAttemptsRemainingToday, 1);
    return (
        <Card className="gap-2">
            <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <Text weight="bold">Dzisiejszy darmowy limit</Text>
                <Text className="text-dense text-muted-foreground">
                    Pozostało: {remaining}/
                    {Math.max(access.freeExamAttemptsPerDay, 1)} egzamin próbny
                </Text>
            </View>
            <Text className="text-dense text-muted-foreground">
                Nielimitowana nauka teorii (powtórki, kategorie, tryb błędów)
                wymaga aktywnej subskrypcji.
            </Text>
            <Text className="text-caption text-muted-foreground">
                Subskrypcję aktywujesz w panelu webowym Drively.
            </Text>
        </Card>
    );
}
