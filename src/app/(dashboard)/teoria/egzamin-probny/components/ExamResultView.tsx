import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';

import { BannerWrapper } from '@/components/BannerWrapper';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { MockExamSessionPayload } from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface ExamResultViewProps {
    session: MockExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
}

interface ResultStatProps {
    label: string;
    value: string;
}

const ResultStat = ({ label, value }: ResultStatProps) => (
    <Card className="bg-card/95 rounded-lg border-0 shadow-sm">
        <CardContent className="space-y-1 p-4">
            <p className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                {label}
            </p>
            <p className="text-2xl font-bold tabular-nums">{value}</p>
        </CardContent>
    </Card>
);

export const ExamResultView = ({
    session,
    onRestart,
    onBack,
}: ExamResultViewProps) => {
    const result = session.result;
    const passed = Boolean(result?.passed);
    const ResultIcon = passed ? CheckCircle2 : XCircle;

    return (
        <section className="space-y-4">
            <BannerWrapper
                className={
                    passed
                        ? 'from-green-600 to-green-600/80'
                        : 'from-destructive to-destructive/80'
                }
            >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-white/15 p-3 backdrop-blur-sm">
                            <ResultIcon className="size-7" />
                        </div>

                        <div className="space-y-1">
                            <p className="text-primary-foreground/80 text-sm font-bold tracking-wide uppercase">
                                Wynik egzaminu próbnego
                            </p>
                            <h2 className="text-2xl font-bold">
                                {passed
                                    ? 'Egzamin zaliczony'
                                    : 'Egzamin niezaliczony'}
                            </h2>
                            <p className="text-primary-foreground/80 text-sm">
                                Próg zaliczenia to {result?.passScore ?? 68}
                                pkt. Możesz od razu rozpocząć kolejną próbę.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                    <ResultStat
                        label="Punkty"
                        value={`${result?.score ?? 0} / ${
                            result?.maxScore ?? 74
                        }`}
                    />
                    <ResultStat
                        label="Poprawne odpowiedzi"
                        value={`${result?.correctAnswers ?? 0} / ${
                            result?.totalAnswers ?? 32
                        }`}
                    />
                    <ResultStat
                        label="Status"
                        value={passed ? 'Zdany' : 'Do poprawy'}
                    />
                </div>
            </BannerWrapper>

            {session.status === 'expired' && (
                <Card className="border-yellow-300 bg-yellow-100 shadow-sm">
                    <CardContent className="p-4 text-sm text-gray-900">
                        Czas egzaminu upłynął przed zakończeniem wszystkich
                        pytań.
                    </CardContent>
                </Card>
            )}

            <div className="flex flex-wrap gap-3">
                <Button onClick={onRestart}>
                    <RotateCcw className="size-4" />
                    Rozpocznij kolejny egzamin
                </Button>

                <Button variant="outline" onClick={onBack}>
                    <ArrowLeft className="size-4" />
                    Wróć do teorii
                </Button>
            </div>
        </section>
    );
};
