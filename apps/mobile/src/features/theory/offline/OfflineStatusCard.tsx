import { type ReactNode } from 'react';
import { View } from 'react-native';

import { HardDrive } from 'lucide-react-native';

import { Card, Text } from '@/components/ui';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { describeOfflineAccess, type OfflineAccess } from './access';
import { formatBytes } from './format';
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
    onDisk,
    children,
}: {
    state: OfflineState;
    access: OfflineAccess;
    /** Bytes on disk; omitted where the screen has not measured them. */
    onDisk?: number;
    children?: ReactNode;
}) {
    const colors = useThemeColors();

    return (
        <Card className="gap-3">
            <View className="flex-row items-start gap-2">
                <HardDrive size={18} color={colors['muted-foreground']} />
                <View className="flex-1 gap-0.5">
                    <Text className="text-sm">
                        Wersja katalogu {state.releaseVersion}, pobrana{' '}
                        {formatDate(
                            toWarsawISODate(new Date(state.downloadedAt)),
                        )}
                        {onDisk === undefined
                            ? ''
                            : `, zajmuje ${formatBytes(onDisk)}`}
                    </Text>
                    <Text className="text-sm text-muted-foreground">
                        {describeOfflineAccess(access)}
                    </Text>
                </View>
            </View>
            {children}
        </Card>
    );
}
