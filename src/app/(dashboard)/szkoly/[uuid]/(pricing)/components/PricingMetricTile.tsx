interface PricingMetricTileProps {
    value: React.ReactNode;
    label: string;
}

export const PricingMetricTile = ({ value, label }: PricingMetricTileProps) => (
    <div className="bg-card flex flex-col items-center rounded-xl border px-3 py-4 text-center">
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="text-muted-foreground text-sm">{label}</p>
    </div>
);
