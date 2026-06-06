import { Calendar, Shield, Users } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffSummaryTilesProps {
    staff: StaffMemberDetails;
}

export const StaffSummaryTiles = ({ staff }: StaffSummaryTilesProps) => (
    <Card>
        <CardHeader>
            <CardTitle>{staff.fullName}</CardTitle>
            <p className="text-muted-foreground text-sm">
                {staff.position || 'Pracownik szkoły'}
            </p>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border p-4">
                <IconText icon={Users} className="text-sm font-bold">
                    Aktywni kursanci
                </IconText>
                <div className="mt-2 text-2xl font-bold">
                    {staff.activeStudents.length}
                </div>
            </div>
            <div className="rounded-xl border p-4">
                <IconText icon={Calendar} className="text-sm font-bold">
                    Nadchodzące lekcje
                </IconText>
                <div className="mt-2 text-2xl font-bold">
                    {staff.upcomingLessons.length}
                </div>
            </div>
            <div className="rounded-xl border p-4">
                <IconText icon={Shield} className="text-sm font-bold">
                    Kategorie
                </IconText>
                <div className="mt-2 text-sm font-bold">
                    {staff.categories.length > 0
                        ? staff.categories.join(', ')
                        : 'Brak'}
                </div>
            </div>
        </CardContent>
    </Card>
);
