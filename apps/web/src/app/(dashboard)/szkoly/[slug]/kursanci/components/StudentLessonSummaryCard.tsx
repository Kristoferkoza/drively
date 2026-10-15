import { Car, Shield, UserX } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { IconText } from '@/components/IconText';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentLessonSummaryCardProps {
    lessons: SchoolStudentDetail['lessons'];
}

export const StudentLessonSummaryCard = ({
    lessons,
}: StudentLessonSummaryCardProps) => (
    <DetailSectionCard
        header={<DetailSectionTitle>Podsumowanie jazd</DetailSectionTitle>}
    >
        <div className="space-y-3 text-sm">
            <IconText icon={Car}>Zaplanowane: {lessons.scheduled}</IconText>
            <IconText icon={Shield}>Zakończone: {lessons.completed}</IconText>
            <IconText icon={Car}>Odwołane: {lessons.cancelled}</IconText>
            <IconText icon={UserX}>Nieobecności: {lessons.noShow}</IconText>
        </div>
    </DetailSectionCard>
);
