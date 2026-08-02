import { DriverZoneMetricCard } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneMetricCard';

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
        <DriverZoneMetricCard
            label="Aktualności formalne"
            value={formalLegalUpdatesCount}
            description="Redakcyjne wpisy oznaczone jako formalności dla kursantów i świeżych kierowców."
        />
        <DriverZoneMetricCard
            label="Checklisty"
            value={formalChecklistsCount}
            description="Krótkie listy kontrolne pomagające sprawdzić dokumenty i kolejne kroki."
        />
        <DriverZoneMetricCard
            label="Słownik"
            value={glossaryCount}
            description="Najważniejsze pojęcia formalne zebrane w jednym miejscu."
        />
    </section>
);
