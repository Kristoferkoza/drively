import { CardWrapper } from '../../components/CardWrapper';

interface StatCellProps {
    value: number;
    label: string;
}

const StatCell = ({ value, label }: StatCellProps) => (
    <div className="bg-card flex flex-col items-center">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-muted-foreground text-sm">{label}</p>
    </div>
);

export const StaffCard = () => {
    return (
        <CardWrapper title="Pracownicy">
            <div className="grid grid-cols-3 gap-2 py-2">
                <StatCell value={9} label="Wszystkich" />
                <StatCell value={8} label="Obecni" />
                <StatCell value={1} label="Nieobecni" />
            </div>
        </CardWrapper>
    );
};
