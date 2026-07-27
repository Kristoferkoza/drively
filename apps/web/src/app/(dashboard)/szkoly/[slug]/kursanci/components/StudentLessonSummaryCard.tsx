import { Car, Shield, UserX } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentLessonSummaryCardProps {
    lessons: SchoolStudentDetail['lessons'];
}

export const StudentLessonSummaryCard = ({
    lessons,
}: StudentLessonSummaryCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle as="h2">Podsumowanie lekcji</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
            <IconText icon={Car}>Zaplanowane: {lessons.scheduled}</IconText>
            <IconText icon={Shield}>Zakończone: {lessons.completed}</IconText>
            <IconText icon={Car}>Odwołane: {lessons.cancelled}</IconText>
            <IconText icon={UserX}>Nieobecności: {lessons.noShow}</IconText>
        </CardContent>
    </Card>
);
