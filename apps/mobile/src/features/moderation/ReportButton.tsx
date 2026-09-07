import { Alert, Pressable } from 'react-native';

import { useMutation } from '@tanstack/react-query';
import { Flag } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { BRAND_NAME } from '@/lib/brand';
import { useThemeColors } from '@/theme/useThemeColors';

import {
    CONTENT_REPORT_REASONS,
    CONTENT_REPORT_REASON_LABELS,
    type ContentReportReason,
} from './api';

interface ReportButtonProps {
    onReport: (reason: ContentReportReason) => Promise<void>;
}

/**
 * "Zgłoś" trigger shared by reviews and chat messages (QA-STORE-005/D1).
 * The reason picker is a native action sheet (`Alert.alert`), not a bespoke
 * modal: four short choices need nothing heavier on a phone, and there is no
 * free-text note here (web has one; the backend field is optional).
 */
export function ReportButton({ onReport }: ReportButtonProps) {
    const colors = useThemeColors();
    const report = useMutation({
        mutationFn: onReport,
        onSuccess: () =>
            Alert.alert(
                'Zgłoszenie wysłane',
                `Dziękujemy, zespół ${BRAND_NAME} je rozpatrzy.`,
            ),
        onError: () =>
            Alert.alert(
                'Nie udało się wysłać zgłoszenia',
                'Spróbuj ponownie później.',
            ),
    });

    const openReasonPicker = () => {
        Alert.alert('Zgłoś', 'Wybierz powód zgłoszenia.', [
            ...CONTENT_REPORT_REASONS.map((reason) => ({
                text: CONTENT_REPORT_REASON_LABELS[reason],
                onPress: () => report.mutate(reason),
            })),
            { text: 'Anuluj', style: 'cancel' as const },
        ]);
    };

    return (
        <Pressable
            onPress={openReasonPicker}
            disabled={report.isPending}
            accessibilityRole="button"
            accessibilityLabel="Zgłoś"
            hitSlop={8}
            className="flex-row items-center gap-1 self-start p-1"
        >
            <Flag size={14} color={colors['muted-foreground']} />
            <Text className="text-caption text-muted-foreground">Zgłoś</Text>
        </Pressable>
    );
}
