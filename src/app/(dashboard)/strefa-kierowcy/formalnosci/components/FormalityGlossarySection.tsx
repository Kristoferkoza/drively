import { BadgeCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';

import type { FormalityGlossaryItem } from './formalityGuideData';

interface FormalityGlossaryCardProps {
    item: FormalityGlossaryItem;
}

interface FormalityGlossarySectionProps {
    items: FormalityGlossaryItem[];
}

const FormalityGlossaryCard = ({ item }: FormalityGlossaryCardProps) => (
    <Card>
        <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
                <BadgeCheck
                    className="text-primary size-4 shrink-0"
                    aria-hidden="true"
                />
                <h3 className="font-bold">{item.term}</h3>
            </div>
            <p className="text-muted-foreground text-sm">{item.description}</p>
        </CardHeader>
    </Card>
);

export const FormalityGlossarySection = ({
    items,
}: FormalityGlossarySectionProps) => (
    <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="text-xl font-bold">Słownik pojęć</h2>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    Krótkie definicje pomagają zrozumieć komunikaty urzędowe,
                    wpisy redakcyjne i wymagania z ofert pracy.
                </p>
            </div>
            <Badge variant="secondary" className="w-fit">
                Podstawy
            </Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
                <FormalityGlossaryCard key={item.term} item={item} />
            ))}
        </div>
    </section>
);
