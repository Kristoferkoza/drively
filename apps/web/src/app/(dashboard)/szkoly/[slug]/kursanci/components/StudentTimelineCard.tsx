import { History } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import type { StudentTimelineItem } from '../lib/schemas';

const studentTimelineCategoryLabels = {
    COURSE: 'Kurs',
    PAYMENT: 'Płatność',
    INSTRUCTOR: 'Instruktor',
    DOCUMENT: 'Dokument',
    LESSON: 'Lekcja',
    EXAM: 'Egzamin',
} as const satisfies Record<StudentTimelineItem['category'], string>;

interface StudentTimelineCardProps {
    timeline: StudentTimelineItem[];
}

export const StudentTimelineCard = ({ timeline }: StudentTimelineCardProps) => (
    <DetailSectionCard
        header={
            <div>
                <DetailSectionTitle>Oś czasu kursanta</DetailSectionTitle>
                <p className="text-muted-foreground text-xs">
                    Najważniejsze zdarzenia z kursu, dokumentów, płatności,
                    instruktora, lekcji i egzaminów.
                </p>
            </div>
        }
    >
        {timeline.length > 0 ? (
            <div className="space-y-2">
                {timeline.map((item) => (
                    <div
                        key={item.id}
                        className="bg-muted/40 rounded-none border p-3 text-sm"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1">
                                <p className="font-bold">{item.title}</p>
                                <p className="text-muted-foreground text-xs">
                                    <DateTime
                                        date={item.occurredAt}
                                        format="datetime"
                                    />
                                    {item.actorName && (
                                        <span> · {item.actorName}</span>
                                    )}
                                </p>
                            </div>
                            <Badge variant="default" showIcon={false}>
                                {studentTimelineCategoryLabels[item.category]}
                            </Badge>
                        </div>

                        {item.description && (
                            <p className="text-muted-foreground mt-2 text-xs">
                                {item.description}
                            </p>
                        )}
                    </div>
                ))}
            </div>
        ) : (
            <EmptyState
                icon={History}
                title="Brak zdarzeń"
                description={
                    'Gdy w kursie coś się wydarzy, na przykład wpłata, lekcja albo zmiana instruktora, zobaczysz to na osi czasu.'
                }
                variant="inline"
            />
        )}
    </DetailSectionCard>
);
