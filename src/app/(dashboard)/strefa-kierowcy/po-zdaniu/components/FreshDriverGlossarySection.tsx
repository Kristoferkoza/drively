import { BookOpenCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';

import type { FreshDriverTerm } from './afterPassingGuideData';

interface FreshDriverTermCardProps {
    item: FreshDriverTerm;
}

interface FreshDriverGlossarySectionProps {
    items: FreshDriverTerm[];
}

const FreshDriverTermCard = ({ item }: FreshDriverTermCardProps) => (
    <Card>
        <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
                <BookOpenCheck
                    className="text-primary size-4 shrink-0"
                    aria-hidden="true"
                />
                <h3 className="font-bold">{item.term}</h3>
            </div>
            <p className="text-muted-foreground text-sm">{item.description}</p>
        </CardHeader>
    </Card>
);

export const FreshDriverGlossarySection = ({
    items,
}: FreshDriverGlossarySectionProps) => (
    <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="text-xl font-bold">Słownik świeżego kierowcy</h2>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    Krótkie definicje pojęć, które szybko pojawiają się przy
                    pierwszym samochodzie i ubezpieczeniu.
                </p>
            </div>
            <Badge variant="secondary" className="w-fit">
                Po kursie
            </Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
                <FreshDriverTermCard key={item.term} item={item} />
            ))}
        </div>
    </section>
);
