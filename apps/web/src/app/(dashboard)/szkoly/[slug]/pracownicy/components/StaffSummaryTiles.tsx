import { Calendar, Shield, Users } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { DATA_SCOPE_LABELS } from '@/lib/work-permissions';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffSummaryTilesProps {
    staff: StaffMemberDetails;
}

export const StaffSummaryTiles = ({ staff }: StaffSummaryTilesProps) => (
    <Card marker>
        <CardHeader>
            <CardTitle>{staff.fullName}</CardTitle>
            <p className="text-muted-foreground text-sm">
                {DATA_SCOPE_LABELS[staff.dataScope]}
            </p>
        </CardHeader>
        <CardContent>
            <MetricTileGrid className="md:grid-cols-3 xl:grid-cols-3">
                <MetricTile
                    variant="bordered"
                    icon={Users}
                    label="Aktywni kursanci"
                    value={staff.activeStudents.length}
                    valueClassName="text-2xl font-bold tabular-nums"
                />
                <MetricTile
                    variant="bordered"
                    icon={Calendar}
                    label="Nadchodzące lekcje"
                    value={staff.upcomingLessons.length}
                    valueClassName="text-2xl font-bold tabular-nums"
                />
                <MetricTile
                    variant="bordered"
                    icon={Shield}
                    label="Kategorie"
                    value={
                        staff.categories.length > 0
                            ? staff.categories.join(', ')
                            : 'Brak'
                    }
                    valueClassName="text-sm font-bold"
                />
            </MetricTileGrid>
        </CardContent>
    </Card>
);
