import { BarChart3 } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';

export const ModerationStatsHeader = () => (
    <div className="space-y-1">
        <IconText icon={BarChart3}>
            <Heading level={2} id="driver-zone-stats-title">
                Statystyki moderacji
            </Heading>
        </IconText>
        <p className="text-muted-foreground text-sm">
            Szybki podgląd obciążenia kolejki, jakości zgłoszeń i czasu reakcji
            moderatorów.
        </p>
    </div>
);
