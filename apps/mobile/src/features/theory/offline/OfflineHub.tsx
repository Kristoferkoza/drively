import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { CloudOff, GraduationCap, Zap } from 'lucide-react-native';

import { Button, Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

import { TheoryEntryCard } from '../TheoryEntryCard';
import { OfflineStatusCard } from './OfflineStatusCard';
import { pendingCount } from './outbox';
import type { OfflineStudy } from './useOfflineStudy';

/**
 * The theory hub when the server cannot be reached and a package is on the phone.
 *
 * It offers exactly what the download can answer for on its own: a drill and a
 * mock exam. Progress, mistakes and exam history are the server's records, and
 * pretending otherwise would be a screen that quietly forgets what the learner
 * did.
 */
export function OfflineHub({
    licenseCategory,
    study,
    onRetry,
}: {
    licenseCategory: string;
    study: OfflineStudy;
    onRetry: () => void;
}) {
    const router = useRouter();
    const colors = useThemeColors();
    const { state, access, catalog } = study;

    if (!state || !access) {
        return null;
    }

    const blocked = catalog === null;
    const examMinutes = Math.round((catalog?.exam.totalSeconds ?? 0) / 60);
    const examQuestions =
        catalog?.exam.blueprint.reduce(
            (total, entry) => total + entry.count,
            0,
        ) ?? 0;

    return (
        <View className="gap-4">
            <View className="flex-row items-start gap-2 rounded-lg border border-border bg-muted p-3">
                <CloudOff size={18} color={colors['muted-foreground']} />
                <Text className="flex-1 text-dense">
                    Brak połączenia z serwerem. Uczysz się z bazy pobranej na
                    telefon.
                </Text>
            </View>

            <OfflineStatusCard
                state={state}
                access={access}
                pending={pendingCount(licenseCategory)}
            />

            <View className="gap-3">
                <TheoryEntryCard
                    icon={GraduationCap}
                    title="Egzamin próbny"
                    subtitle={`${examQuestions} pytań · ${examMinutes} min`}
                    disabled={blocked}
                    disabledHint="Niedostępne, dopóki telefon nie połączy się z serwerem"
                    onPress={() =>
                        router.push({
                            pathname: '/teoria/egzamin',
                            params: { licenseCategory },
                        })
                    }
                />
                <TheoryEntryCard
                    icon={Zap}
                    title="Szybka powtórka"
                    subtitle={`5 pytań z ${catalog?.questions.length ?? 0} pobranych`}
                    disabled={blocked}
                    disabledHint="Niedostępne, dopóki telefon nie połączy się z serwerem"
                    onPress={() =>
                        router.push({
                            pathname: '/teoria/powtorka',
                            params: { licenseCategory },
                        })
                    }
                />
            </View>

            <Text className="text-dense text-muted-foreground">
                Odpowiedzi i wyniki czekają na telefonie i trafią do postępu
                oraz do historii egzaminów przy pierwszym połączeniu. Twoje
                błędy i nauka z kategorii wracają razem z siecią.
            </Text>

            <Button variant="outline" onPress={onRetry}>
                Spróbuj połączyć się ponownie
            </Button>
        </View>
    );
}
