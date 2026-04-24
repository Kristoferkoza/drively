import React from 'react';

import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { MockExamSessionPayload } from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface ExamResultViewProps {
    session: MockExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
}

export const ExamResultView = ({
    session,
    onRestart,
    onBack,
}: ExamResultViewProps) => {
    const result = session.result;

    return (
        <section className="space-y-4">
            <div className="bg-card border-border space-y-4 rounded-xl border p-6">
                <div className="flex items-start gap-3">
                    {result?.passed ? (
                        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-green-600" />
                    ) : (
                        <XCircle className="text-destructive mt-0.5 size-6 shrink-0" />
                    )}

                    <div className="space-y-1">
                        <h2 className="text-xl font-bold">
                            {result?.passed
                                ? 'Egzamin zaliczony'
                                : 'Egzamin niezaliczony'}
                        </h2>

                        <p className="text-muted-foreground">
                            Wynik: {result?.score ?? 0} /{' '}
                            {result?.maxScore ?? 74} pkt
                        </p>

                        <p className="text-muted-foreground">
                            Poprawne odpowiedzi: {result?.correctAnswers ?? 0} /{' '}
                            {result?.totalAnswers ?? 32}
                        </p>

                        <p className="text-muted-foreground">
                            Próg zaliczenia: {result?.passScore ?? 68} pkt
                        </p>
                    </div>
                </div>

                {session.status === 'expired' && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        Czas egzaminu upłynął przed zakończeniem wszystkich
                        pytań.
                    </div>
                )}
            </div>

            <div className="flex flex-wrap gap-3">
                <Button onClick={onRestart}>
                    <RotateCcw className="mr-2 size-4" />
                    Rozpocznij kolejny egzamin
                </Button>

                <Button variant="outline" onClick={onBack}>
                    Wróć do teorii
                </Button>
            </div>
        </section>
    );
};
