import { type ReactNode } from 'react';
import { View, type TextStyle } from 'react-native';
import { useRouter } from 'expo-router';

import { History, Lock, type LucideIcon } from 'lucide-react-native';

import { Group, Label, NavRow, Row, Text } from '@/components/ui';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { plural } from '@/lib/plural';
import { theoryRoutes } from '@/lib/routes';
import { useThemeColors } from '@/theme/useThemeColors';

import { type ExamAttempt, type TheorySummary } from './api';

const HISTORY_PREVIEW = 3;

export function RecentExamsGroup({
    attempts,
    code,
}: {
    attempts: ExamAttempt[];
    code: string;
}) {
    const router = useRouter();
    const preview = attempts.slice(0, HISTORY_PREVIEW);

    return (
        <Group title="Ostatnie egzaminy">
            {attempts.length === 0 ? (
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Nie masz jeszcze żadnych egzaminów próbnych.
                    </Text>
                </View>
            ) : (
                <>
                    {preview.map((attempt) => (
                        <AttemptRow key={attempt.sessionId} attempt={attempt} />
                    ))}
                    {/* From the first attempt: the pass
                                            threshold, time and correct count
                                            live only on the history screen. */}
                    <NavRow
                        icon={History}
                        label="Historia egzaminów"
                        description="Próg, czas i poprawne odpowiedzi"
                        trailing={
                            <Figure>{`${attempts.length} ${plural(attempts.length, 'podejście', 'podejścia', 'podejść')}`}</Figure>
                        }
                        onPress={() =>
                            router.push({
                                pathname: theoryRoutes.history.format(),
                                params: {
                                    licenseCategory: code,
                                },
                            })
                        }
                        last
                    />
                </>
            )}
        </Group>
    );
}

export function TheoryAccessGroup({
    hasAccess,
    freeRemaining,
    freePerDay,
}: {
    hasAccess: boolean;
    freeRemaining: number;
    freePerDay: number;
}) {
    return (
        <Group title="Dostęp">
            <Row
                label="Nauka teorii"
                value={hasAccess ? 'Pełny dostęp' : 'Wymaga subskrypcji'}
                last={hasAccess}
            />
            {!hasAccess && (
                <>
                    <Row
                        label="Darmowe egzaminy dzisiaj"
                        value={`${freeRemaining} z ${freePerDay}`}
                        hint={
                            freeRemaining === 0 ? 'limit wyczerpany' : undefined
                        }
                        danger={freeRemaining === 0}
                    />
                    {/* ponytail: mobile has no checkout
                                                and no web origin to link to, so the
                                                upsell stays informational until then. */}
                    <View className="px-5 py-3">
                        <Text className="text-dense text-muted-foreground">
                            Nielimitowana nauka teorii (powtórki, kategorie,
                            tryb błędów) wymaga aktywnej subskrypcji.
                            Subskrypcję aktywujesz w panelu webowym {BRAND_NAME}
                            .
                        </Text>
                    </View>
                </>
            )}
        </Group>
    );
}

// Scores, counts and dates are scanned down a column rather than read
// (DESIGN.md §5 point 4). `Row` gives this to its value on its own; every
// figure this screen draws itself has to ask for it.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// Drawn here rather than with `ProgressBar`, whose track and fill are theme
// colours that vanish against the plate's blue.
export function QuestionBankProgress({ summary }: { summary: TheorySummary }) {
    const { answeredQuestions, totalQuestions } = summary;
    const percent =
        totalQuestions > 0
            ? Math.min(
                  100,
                  Math.round((answeredQuestions / totalQuestions) * 100),
              )
            : 0;

    return (
        <View className="gap-2 border-t border-primary-foreground/25 pt-4">
            {/* Both sides give way: "1120 z 1120 · 100%" next to the label is
                the width this line is worst at, and on a 320 px phone one of
                them has to wrap rather than run off the edge. */}
            <View className="flex-row items-end justify-between gap-3">
                <Label className="shrink text-primary-foreground opacity-70">
                    Przerobione pytania
                </Label>
                <Text
                    weight="bold"
                    className="shrink text-right text-dense text-primary-foreground"
                    style={TABULAR}
                >
                    {totalQuestions > 0
                        ? `${answeredQuestions} z ${totalQuestions} · ${percent}%`
                        : 'Brak pytań w tej kategorii'}
                </Text>
            </View>
            {totalQuestions > 0 && (
                <View
                    className="h-1.5 overflow-hidden rounded-sm bg-primary-foreground/25"
                    accessibilityRole="progressbar"
                    accessibilityLabel={`Przerobione pytania: ${answeredQuestions} z ${totalQuestions}`}
                >
                    <View
                        className="h-full bg-primary-foreground"
                        style={{ width: `${percent}%` }}
                    />
                </View>
            )}
        </View>
    );
}

// Locked, the row keeps its shape and swaps the chevron for a padlock, so what
// stops it is a glyph and a sentence rather than a lighter grey. Local, because
// nothing else in the app navigates somewhere the learner may be refused.
export function EntryRow({
    icon: Icon,
    label,
    description,
    trailing,
    locked,
    lockedHint,
    onPress,
    last = false,
}: {
    icon: LucideIcon;
    label: string;
    description: string;
    /** Sits before the chevron or the padlock: a count, a short value. */
    trailing?: ReactNode;
    locked: boolean;
    /** Replaces the description and says why the row does not open. */
    lockedHint: string;
    onPress: () => void;
    /** Same contract as `NavRow`: the hairline is the row's, not a spacer's. */
    last?: boolean;
}) {
    const colors = useThemeColors();

    if (!locked) {
        return (
            <NavRow
                icon={Icon}
                label={label}
                description={description}
                trailing={trailing}
                onPress={onPress}
                last={last}
            />
        );
    }

    return (
        <View
            accessible
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            accessibilityLabel={`${label}. ${lockedHint}`}
            // NavRow's own metrics, so a locked entry keeps its place in the
            // list instead of collapsing into a shorter row.
            className={cn(
                'min-h-[56px] flex-row items-start gap-3 px-5 py-3 opacity-60',
                !last && 'border-b border-border',
            )}
        >
            <View className="mt-0.5">
                <Icon size={20} color={colors['muted-foreground']} />
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{label}</Text>
                <Text className="text-dense text-muted-foreground">
                    {lockedHint}
                </Text>
            </View>
            {trailing}
            <Lock size={20} color={colors['muted-foreground']} />
        </View>
    );
}

// The elapsed clock replaces the verdict, because that answers a different
// question. Laid out here rather than with `Row`, which aligns one figure slot
// while this row has two columns of digits; its metrics and hairline are kept.
function AttemptRow({ attempt }: { attempt: ExamAttempt }) {
    const verdict =
        attempt.status === 'expired'
            ? 'czas minął'
            : attempt.passed
              ? 'zdany'
              : 'niezdany';

    return (
        <View className="min-h-[44px] flex-row items-center justify-between gap-3 border-b border-border px-5 py-3">
            <View className="shrink gap-0.5">
                <Text className="text-dense" style={TABULAR}>
                    {`${attempt.score}/${attempt.maxScore} pkt`}
                </Text>
                {/* The word carries the outcome; the colour only repeats it. */}
                <Text
                    className={cn(
                        'text-caption',
                        attempt.passed
                            ? 'text-muted-foreground'
                            : 'text-destructive',
                    )}
                >
                    {verdict}
                </Text>
            </View>
            <Text
                className="shrink text-right text-dense text-muted-foreground"
                style={TABULAR}
            >
                {formatDateTime(attempt.startedAt)}
            </Text>
        </View>
    );
}

/** A short figure before a row's chevron, in digits that line up. */
export function Figure({ children }: { children: string }) {
    return (
        <Text className="text-dense text-muted-foreground" style={TABULAR}>
            {children}
        </Text>
    );
}
