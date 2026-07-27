import { CheckCircle2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { StudentRisk } from '../lib/schemas';

interface StudentRisksCardProps {
    risks: StudentRisk[];
}

const riskSeverityLabels = {
    HIGH: 'Wysokie',
    MEDIUM: 'Średnie',
    LOW: 'Niskie',
} as const satisfies Record<StudentRisk['severity'], string>;

const riskSeverityVariants = {
    HIGH: 'destructive',
    MEDIUM: 'warning',
    LOW: 'pending',
} as const satisfies Record<StudentRisk['severity'], BadgeVariant>;

const riskCategoryLabels = {
    INSTRUCTOR: 'Instruktor',
    DOCUMENT: 'Dokumenty',
    PAYMENT: 'Płatności',
    LESSON: 'Lekcje',
    EXAM: 'Egzaminy',
} as const satisfies Record<StudentRisk['category'], string>;

export const StudentRisksCard = ({ risks }: StudentRisksCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle as="h2">Ryzyka kursanta</CardTitle>
        </CardHeader>
        <CardContent>
            {risks.length > 0 ? (
                <div className="space-y-2">
                    {risks.map((risk) => (
                        <div
                            key={risk.id}
                            className="bg-muted/40 space-y-2 rounded-none border p-3 text-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="space-y-1">
                                    <p className="font-bold">{risk.title}</p>
                                    <p className="text-muted-foreground text-xs">
                                        {riskCategoryLabels[risk.category]}
                                    </p>
                                </div>
                                <Badge
                                    variant={
                                        riskSeverityVariants[risk.severity]
                                    }
                                    showIcon={false}
                                >
                                    {riskSeverityLabels[risk.severity]}
                                </Badge>
                            </div>

                            <p className="text-muted-foreground text-xs">
                                {risk.description}
                            </p>

                            {risk.actionLabel && (
                                <p className="text-xs font-bold">
                                    {risk.actionLabel}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={CheckCircle2}
                    title="Brak wykrytych ryzyk"
                    description="Kursant nie ma aktualnie najważniejszych blokad operacyjnych."
                    variant="inline"
                />
            )}
        </CardContent>
    </Card>
);
