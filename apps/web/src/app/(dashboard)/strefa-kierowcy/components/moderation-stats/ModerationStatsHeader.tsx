import { BarChart3 } from 'lucide-react';

import { IconText } from '@/components/IconText';

export const ModerationStatsHeader = () => (
    <div className="space-y-1">
        <IconText icon={BarChart3}>
            <h2 id="driver-zone-stats-title" className="text-lg font-bold">
                Statystyki moderacji
            </h2>
        </IconText>
        <p className="text-muted-foreground text-sm">
            Szybki podgląd obciążenia kolejki, jakości zgłoszeń i czasu reakcji
            moderatorów.
        </p>
    </div>
);
