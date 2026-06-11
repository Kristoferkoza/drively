import type { LucideIcon } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardHeader } from '@/components/ui/card';

interface MaterialComparisonSummaryCardProps {
    icon: LucideIcon;
    label: string;
    value: string;
}

export const MaterialComparisonSummaryCard = ({
    icon: Icon,
    label,
    value,
}: MaterialComparisonSummaryCardProps) => (
    <Card>
        <CardHeader className="space-y-3">
            <BgIcon icon={Icon} color="purple" />
            <div className="space-y-1">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="font-bold text-balance">{value}</p>
            </div>
        </CardHeader>
    </Card>
);
