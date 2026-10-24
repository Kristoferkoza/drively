import { MetricTile } from '@/components/metrics';

interface FormalitySummarySectionProps {
    formalLegalUpdatesCount: number;
    formalChecklistsCount: number;
    glossaryCount: number;
}

export const FormalitySummarySection = ({
    formalLegalUpdatesCount,
    formalChecklistsCount,
    glossaryCount,
}: FormalitySummarySectionProps) => (
    <section className="grid gap-4 md:grid-cols-3">
        <MetricTile
            variant="card"
            label="Aktualności formalne"
            value={formalLegalUpdatesCount}
            helper="Redakcyjne wpisy oznaczone jako formalności dla kursantów i świeżych kierowców."
        />
        <MetricTile
            variant="card"
            label="Checklisty"
            value={formalChecklistsCount}
            helper="Krótkie listy kontrolne pomagające sprawdzić dokumenty i kolejne kroki."
        />
        <MetricTile
            variant="card"
            label="Słownik"
            value={glossaryCount}
            helper="Krótkie wyjaśnienia pojęć z urzędu, PKK i WORD."
        />
    </section>
);
