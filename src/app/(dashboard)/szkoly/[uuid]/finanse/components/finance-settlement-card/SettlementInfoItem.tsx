interface SettlementInfoItemProps {
    label: string;
    value: React.ReactNode;
}

export const SettlementInfoItem = ({
    label,
    value,
}: SettlementInfoItemProps) => (
    <div>
        <p className="text-muted-foreground">{label}</p>
        <div className="font-bold tabular-nums">{value}</div>
    </div>
);
