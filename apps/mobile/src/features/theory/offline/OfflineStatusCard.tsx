import { View } from 'react-native';

import { HardDrive } from 'lucide-react-native';

import { Card, Text } from '@/components/ui';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { describeOfflineAccess, type OfflineAccess } from './access';
import type { OfflineState } from './storage';

/**
 * What this phone holds and until when it may use it.
 *
 * Shown wherever the downloaded catalog is in play, because the version and the
 * download date are the only way a learner can tell whether they are studying
 * from questions the ministry still asks.
 */
export function OfflineStatusCard({
    state,
    access,
    pending = 0,
}: {
    state: OfflineState;
    access: OfflineAccess;
    /** Answers and attempts still waiting to reach the server. */
    pending?: number;
}) {
    const colors = useThemeColors();

    return (
        <Card className="gap-3">
            <View className="flex-row items-start gap-2">
                <HardDrive size={18} color={colors['muted-foreground']} />
                <View className="flex-1 gap-0.5">
                    <Text className="text-dense">
                        Wersja katalogu {state.releaseVersion}, pobrana{' '}
                        {formatDate(
                            toWarsawISODate(new Date(state.downloadedAt)),
                        )}
                    </Text>
                    <Text className="text-dense text-muted-foreground">
                        {describeOfflineAccess(access)}
                    </Text>
                    {pending > 0 ? (
                        // Deliberately not "N odpowiedzi": the queue holds exam
                        // attempts too, and a count with a colon says the same
                        // thing without naming the wrong noun.
                        <Text className="text-dense text-muted-foreground">
                            Czeka na wysłanie: {pending}. Wyślemy je przy
                            pierwszym połączeniu z serwerem.
                        </Text>
                    ) : null}
                </View>
            </View>
        </Card>
    );
}
