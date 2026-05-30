interface StatCellProps {
    value: number;
    label: string;
}

export const StatCell = ({ value, label }: StatCellProps) => (
    <div className="bg-card flex flex-col items-center">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-muted-foreground text-sm">{label}</p>
    </div>
);
