import Link from 'next/link';

import { CalendarCheck2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { DriverZoneMetricCard } from '../../components/DriverZoneMetricCard';

interface ExamSummarySectionProps {
    allExamMaterialsCount: number;
    checklistMaterialsCount: number;
    lastWeekPreparationHref: string;
}

export const ExamSummarySection = ({
    allExamMaterialsCount,
    checklistMaterialsCount,
    lastWeekPreparationHref,
}: ExamSummarySectionProps) => (
    <section className="grid gap-4 md:grid-cols-3">
        <DriverZoneMetricCard
            label="Materiały przed egzaminem"
            value={allExamMaterialsCount}
            description="Opublikowane treści oznaczone etapem przed egzaminem państwowym."
        />
        <DriverZoneMetricCard
            label="Checklisty"
            value={checklistMaterialsCount}
            description="Listy kontrolne do szybkiego sprawdzenia przed teorią lub praktyką."
        />
        <Card>
            <CardHeader className="space-y-2">
                <div className="flex items-center gap-2">
                    <CalendarCheck2
                        className="text-primary size-5 shrink-0"
                        aria-hidden="true"
                    />
                    <h2 className="text-lg font-bold">Ostatni tydzień</h2>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                <p className="text-muted-foreground text-sm">
                    W ostatnich dniach skup się na powtórce zasad, jednej
                    jeździe kontrolnej, dokumentach, śnie i spokojnym dojeździe
                    do WORD.
                </p>
                <Button asChild size="sm" variant="outline">
                    <Link href={lastWeekPreparationHref}>Zobacz plan</Link>
                </Button>
            </CardContent>
        </Card>
    </section>
);
