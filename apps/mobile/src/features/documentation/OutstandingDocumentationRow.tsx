import { Pressable, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { Badge, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import type { OutstandingDocumentation } from './api';

/**
 * One lesson whose paperwork is still open (L26-MOB-C01 slice 3/3).
 *
 * The badge appears only once a threshold has actually passed. An entry from an
 * hour ago is not late, and marking it would teach the instructor to ignore the
 * colour by the end of the first week.
 */
const DUE_BADGE = {
    INSTRUCTOR_OVERDUE: { variant: 'warning' as const, label: 'Po terminie' },
    MANAGER_ESCALATION: { variant: 'destructive' as const, label: 'Eskalacja' },
};

export function OutstandingDocumentationRow({
    entry,
    onPress,
    first = false,
    last = false,
}: {
    entry: OutstandingDocumentation;
    onPress: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const due = entry.due_level ? DUE_BADGE[entry.due_level] : null;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Dokumentacja: ${entry.student_name}, ${formatDate(
                entry.lesson_date,
            )}`}
            onPress={onPress}
            className={cn(
                'flex-row items-center gap-3 border-b border-border bg-card px-5 py-3 active:bg-muted',
                first && 'border-t',
                last && 'border-b-0',
            )}
        >
            <>
                <View className="flex-1 gap-1">
                    <Text weight="bold">{entry.student_name}</Text>
                    <Text className="text-dense text-muted-foreground">
                        {`${formatDate(entry.lesson_date)} · ${entry.instructor_name}`}
                    </Text>
                    {due && <Badge variant={due.variant}>{due.label}</Badge>}
                </View>

                <ChevronRight size={20} color={colors['muted-foreground']} />
            </>
        </Pressable>
    );
}
