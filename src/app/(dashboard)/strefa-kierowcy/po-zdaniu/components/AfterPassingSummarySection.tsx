import { DriverZoneMetricCard } from '../../components/DriverZoneMetricCard';

interface AfterPassingSummarySectionProps {
    afterPassedMaterialsCount: number;
    shortcutsCount: number;
    glossaryCount: number;
}

export const AfterPassingSummarySection = ({
    afterPassedMaterialsCount,
    shortcutsCount,
    glossaryCount,
}: AfterPassingSummarySectionProps) => (
    <section className="grid gap-4 md:grid-cols-3">
        <DriverZoneMetricCard
            label="Materiały po zdaniu"
            value={afterPassedMaterialsCount}
            description="Treści oznaczone etapem po zdanym egzaminie i przydatne po zakończeniu kursu."
        />
        <DriverZoneMetricCard
            label="Podstawowe obszary"
            value={shortcutsCount}
            description="Dokument, auto, eksploatacja i bezpieczna jazda jako pierwsze decyzje świeżego kierowcy."
        />
        <DriverZoneMetricCard
            label="Słownik"
            value={glossaryCount}
            description="Pojęcia, które pojawiają się przy aucie, ubezpieczeniu i pierwszych formalnościach."
        />
    </section>
);
