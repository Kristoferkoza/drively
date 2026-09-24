import { BookOpenCheck } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import type { TheoryPracticeSignal } from '../lib/schemas/theory-practice';

/** Informational: passing the question bank is not passing the exam the act means. */
export const StudentTheoryPracticeCard = ({
    signal,
}: {
    signal: TheoryPracticeSignal | null;
}) => {
    if (!signal) return null;

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                        <DetailSectionTitle>
                            Nauka teorii w aplikacji
                        </DetailSectionTitle>
                        <p className="text-muted-foreground text-xs">
                            Podgląd informacyjny, nie wpływa na checklistę
                            gotowości ani na zaświadczenie.
                        </p>
                    </div>
                    {signal.attemptCount > 0 && (
                        <Badge variant="secondary">
                            Zdane próby: {signal.passedCount}/
                            {signal.attemptCount}
                        </Badge>
                    )}
                </div>
            }
        >
            {signal.attemptCount === 0 ? (
                <EmptyState
                    icon={BookOpenCheck}
                    title="Kursant nie rozwiązał jeszcze egzaminu próbnego"
                    description="Gdy zacznie ćwiczyć w aplikacji, zobaczysz tu jego wyniki."
                    variant="inline"
                />
            ) : (
                <ul className="space-y-2">
                    {signal.attempts.map((attempt, index) => (
                        <li
                            key={`${attempt.finishedAt?.toISOString() ?? 'brak'}-${index}`}
                            className="bg-muted/50 flex flex-wrap items-center justify-between gap-2 rounded-none px-3 py-2 text-sm"
                        >
                            <span>
                                {attempt.finishedAt ? (
                                    <DateTime
                                        date={attempt.finishedAt}
                                        format="date"
                                    />
                                ) : (
                                    'Bez daty'
                                )}{' '}
                                · kat. {attempt.category}
                            </span>
                            <span className="flex items-center gap-2 tabular-nums">
                                {attempt.score}/{attempt.maxScore} pkt
                                <Badge
                                    variant={
                                        attempt.passed ? 'success' : 'warning'
                                    }
                                >
                                    {attempt.passed ? 'Zdany' : 'Niezdany'}
                                </Badge>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </DetailSectionCard>
    );
};
