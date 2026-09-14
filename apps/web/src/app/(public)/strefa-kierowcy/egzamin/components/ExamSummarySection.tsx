import Link from 'next/link';

import { CalendarCheck2 } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { MetricTile } from '@/components/metrics';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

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
        <MetricTile
            variant="card"
            label="Materiały przed egzaminem"
            value={allExamMaterialsCount}
            helper="Opublikowane treści oznaczone etapem przed egzaminem państwowym."
        />
        <MetricTile
            variant="card"
            label="Checklisty"
            value={checklistMaterialsCount}
            helper="Listy kontrolne do szybkiego sprawdzenia przed teorią lub praktyką."
        />
        <Card>
            <CardHeader className="space-y-2">
                <IconText icon={CalendarCheck2} iconTone="primary">
                    <Heading level={2}>Ostatni tydzień</Heading>
                </IconText>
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
