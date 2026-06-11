import Link from 'next/link';

import { AlertTriangle } from 'lucide-react';

import { Card, CardHeader } from '@/components/ui/card';

import type { ExamMistake } from './examGuideData';

interface ExamMistakeCardProps {
    mistake: ExamMistake;
}

interface ExamMistakesSectionProps {
    mistakes: ExamMistake[];
}

const ExamMistakeCard = ({ mistake }: ExamMistakeCardProps) => (
    <Link href={mistake.href} className="group block rounded-xl">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-2">
                <div className="flex items-center gap-2">
                    <AlertTriangle
                        className="size-4 shrink-0 text-yellow-700"
                        aria-hidden="true"
                    />
                    <h3 className="font-bold">{mistake.title}</h3>
                </div>
                <p className="text-muted-foreground text-sm">
                    {mistake.description}
                </p>
            </CardHeader>
        </Card>
    </Link>
);

export const ExamMistakesSection = ({ mistakes }: ExamMistakesSectionProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">
                Najczęstsze błędy do przepracowania
            </h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                To szybka baza problemów, które można powiązać z materiałami,
                jazdą kontrolną albo rozmową z instruktorem.
            </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {mistakes.map((mistake) => (
                <ExamMistakeCard key={mistake.title} mistake={mistake} />
            ))}
        </div>
    </section>
);
