import { StickyNote } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { IconText } from '@/components/IconText';

interface StudentNotesCardProps {
    schoolNotes: string;
}

export const StudentNotesCard = ({ schoolNotes }: StudentNotesCardProps) => (
    <DetailSectionCard
        header={<DetailSectionTitle>Notatki szkoły</DetailSectionTitle>}
    >
        <IconText icon={StickyNote} className="text-sm">
            {schoolNotes || 'Brak notatek dla tego kursanta.'}
        </IconText>
    </DetailSectionCard>
);
