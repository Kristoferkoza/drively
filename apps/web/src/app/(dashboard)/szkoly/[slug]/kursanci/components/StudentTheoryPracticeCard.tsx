import { BookOpenCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import type { TheoryPracticeSignal } from '../lib/theoryPracticeSchemas';

/**
 * The student's practice in the Drively question bank (L26-TEO-02).
 *
 * Informational on purpose. Passing the question bank is not passing the exam
 * the act means, so nothing here touches the readiness checklist — the card
 * says so rather than leaving the office to assume otherwise.
 */
export const StudentTheoryPracticeCard = ({
    signal,
}: {
    signal: TheoryPracticeSignal | null;
}) => {
    if (!signal) return null;

    return (
        <div className="bg-card space-y-3 rounded-sm border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="font-heading text-sm font-bold">
                        Nauka teorii w aplikacji
                    </h2>
                    <p className="text-muted-foreground text-xs">
                        Podgląd informacyjny — nie wpływa na checklistę
                        gotowości ani na zaświadczenie.
                    </p>
                </div>
                {signal.attemptCount > 0 && (
                    <Badge variant="secondary">
                        Zdane próby: {signal.passedCount}/{signal.attemptCount}
                    </Badge>
                )}
            </div>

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
        </div>
    );
};
