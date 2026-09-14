import Link from 'next/link';

import { AlertTriangle } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';

import type { DriverZoneExamMistake } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';

import { createGuideMaterialHref } from '../../components/guide-sections';

interface ExamMistakeCardProps {
    mistake: DriverZoneExamMistake;
}

interface ExamMistakesSectionProps {
    mistakes: DriverZoneExamMistake[];
}

const severityLabels: Record<DriverZoneExamMistake['severity'], string> = {
    LOW: 'Niski wpływ',
    MEDIUM: 'Częsty błąd',
    HIGH: 'Wysokie ryzyko',
};

const getMistakeHref = (mistake: DriverZoneExamMistake) => {
    if (!mistake.materialSearchTag) {
        return createGuideMaterialHref({ tag: 'bledy-egzaminacyjne' });
    }

    return createGuideMaterialHref({ tag: mistake.materialSearchTag });
};

const ExamMistakeCard = ({ mistake }: ExamMistakeCardProps) => (
    <Link href={getMistakeHref(mistake)} className="group block rounded-md">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                        <AlertTriangle
                            className="text-warning-text size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <h3 className="font-bold">{mistake.title}</h3>
                    </div>
                    <Badge variant="secondary">
                        {severityLabels[mistake.severity]}
                    </Badge>
                </div>
                <p className="text-muted-foreground text-sm">
                    {mistake.description}
                </p>
                {mistake.recommendedAction && (
                    <p className="text-sm">{mistake.recommendedAction}</p>
                )}
            </CardHeader>
        </Card>
    </Link>
);

export const ExamMistakesSection = ({ mistakes }: ExamMistakesSectionProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <Heading level={2}>Najczęstsze błędy do przepracowania</Heading>
            <p className="text-muted-foreground max-w-3xl text-sm">
                To baza problemów zarządzana z panelu administracyjnego. Każdy
                błąd może prowadzić do materiałów, jazdy kontrolnej albo rozmowy
                z instruktorem.
            </p>
        </div>
        {mistakes.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {mistakes.map((mistake) => (
                    <ExamMistakeCard key={mistake.uuid} mistake={mistake} />
                ))}
            </div>
        ) : (
            <Card>
                <CardHeader>
                    <p className="text-muted-foreground text-sm">
                        Baza błędów egzaminacyjnych jest jeszcze uzupełniana.
                        Wróć do sekcji materiałów, żeby znaleźć poradniki przed
                        egzaminem.
                    </p>
                </CardHeader>
            </Card>
        )}
    </section>
);
