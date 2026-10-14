import { Calendar, Shield, Users } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { DATA_SCOPE_LABELS } from '@/lib/work-permissions';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffSummaryTilesProps {
    staff: StaffMemberDetails;
    canViewStudents: boolean;
    canViewLessons: boolean;
}

export const StaffSummaryTiles = ({
    staff,
    canViewStudents,
    canViewLessons,
}: StaffSummaryTilesProps) => (
    <Card marker>
        <CardHeader>
            <CardTitle>{staff.fullName}</CardTitle>
            <p className="text-muted-foreground text-sm">
                {DATA_SCOPE_LABELS[staff.dataScope]}
            </p>
        </CardHeader>
        <CardContent>
            <MetricTileGrid
                className={
                    canViewStudents && canViewLessons
                        ? 'md:grid-cols-3 xl:grid-cols-3'
                        : 'xl:grid-cols-2'
                }
            >
                {canViewStudents && (
                    <MetricTile
                        variant="bordered"
                        icon={Users}
                        label="Aktywni kursanci"
                        value={staff.activeStudentsCount}
                        valueClassName="text-2xl font-bold tabular-nums"
                    />
                )}
                {canViewLessons && (
                    <MetricTile
                        variant="bordered"
                        icon={Calendar}
                        label="Nadchodzące jazdy"
                        value={staff.upcomingLessonsCount}
                        valueClassName="text-2xl font-bold tabular-nums"
                    />
                )}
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
