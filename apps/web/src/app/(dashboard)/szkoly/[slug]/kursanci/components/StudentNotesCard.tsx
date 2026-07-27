import { StickyNote } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface StudentNotesCardProps {
    schoolNotes: string;
}

export const StudentNotesCard = ({ schoolNotes }: StudentNotesCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle as="h2">Notatki szkoły</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
            <IconText icon={StickyNote}>
                {schoolNotes || 'Brak notatek dla tego kursanta.'}
            </IconText>
        </CardContent>
    </Card>
);
